import sys
import re
from awsglue.transforms import *
from awsglue.utils import getResolvedOptions
from pyspark.context import SparkContext
from awsglue.context import GlueContext
from awsglue.job import Job
from pyspark.sql import functions as F
from pyspark.sql.types import IntegerType, DoubleType, StringType

# -------------------------------------------------------
# INITIALIZATION
# Glue always starts with this boilerplate.
# It sets up Spark (the processing engine) and Glue context.
# -------------------------------------------------------

args = getResolvedOptions(sys.argv, [
    'JOB_NAME',
    'raw_bucket',
    'processed_bucket'
])

sc = SparkContext()
glueContext = GlueContext(sc)
spark = glueContext.spark_session
job = Job(glueContext)
job.init(args['JOB_NAME'], args)

logger = glueContext.get_logger()
logger.info("=== Sales ETL Job Starting ===")
logger.info(f"Raw bucket: {args['raw_bucket']}")
logger.info(f"Processed bucket: {args['processed_bucket']}")

# -------------------------------------------------------
# STEP 1: READ RAW DATA FROM S3
# Read all CSV files from the raw bucket.
# We read everything as strings first — don't let Spark 
# guess data types. We'll convert them ourselves later.
# -------------------------------------------------------

raw_path = f"s3://{args['raw_bucket']}/"

logger.info(f"Reading CSVs from: {raw_path}")

raw_df = spark.read \
    .option("header", "true") \
    .option("inferSchema", "false") \
    .option("multiline", "false") \
    .option("escape", '"') \
    .option("quote", '"') \
    .option("encoding", "UTF-8") \
    .csv(raw_path)

total_raw = raw_df.count()
logger.info(f"Total rows read from raw CSVs: {total_raw}")
logger.info(f"Columns detected: {raw_df.columns}")

# -------------------------------------------------------
# STEP 2: REMOVE DUPLICATES
# If the same file was uploaded twice, we'd have duplicate
# rows. transaction_id should be unique per row. 
# dropDuplicates keeps only one copy of each duplicate.
# -------------------------------------------------------

raw_df = raw_df.dropDuplicates(["transaction_id", "product_name", "date", "store_id"])

after_dedup = raw_df.count()
logger.info(f"After deduplication: {after_dedup} rows (removed {total_raw - after_dedup} duplicates)")

# -------------------------------------------------------
# STEP 3: DEFINE PRODUCT NAME STANDARDIZATION
# This fixes product names typed differently by different
# cashiers. All variants map to one canonical name.
# We use a UDF (User Defined Function) — a Python function
# that runs on every row.
# -------------------------------------------------------

product_name_map = {
    "coke 500ml": "coca cola 500ml",
    "coke_500ml": "coca cola 500ml",
    "coca-cola 500ml": "coca cola 500ml",
    "pepsi 500 ml": "pepsi 500ml",
    "lays chips": "lay's chips classic",
    "lays_chips_classic": "lay's chips classic",
    "maggi": "maggi 2 minute",
    "parlg biscuit": "parle-g biscuits",
    "parleg biscuits": "parle-g biscuits",
    "amul butter": "amul butter 100g",
    "dettol": "dettol soap",
}

def clean_product_name(name):
    if name is None:
        return None
    cleaned = name.strip().lower()
    cleaned = re.sub(r'\s+', ' ', cleaned)
    return product_name_map.get(cleaned, cleaned)

clean_product_udf = F.udf(clean_product_name, StringType())

# -------------------------------------------------------
# STEP 4: APPLY ALL TRANSFORMATIONS
# Each withColumn either adds a new column or replaces
# an existing column with transformed values.
# We create new _clean columns alongside originals so
# we can see what changed.
# -------------------------------------------------------

transformed_df = raw_df \
    .withColumn(
        "date_clean",
        F.to_date(F.col("date"), "yyyy-MM-dd")
    ) \
    .withColumn(
        "store_id_clean",
        F.upper(F.trim(F.col("store_id")))
    ) \
    .withColumn(
        "product_name_clean",
        clean_product_udf(F.col("product_name"))
    ) \
    .withColumn(
        "category_clean",
        F.initcap(F.trim(F.col("category")))
    ) \
    .withColumn(
        "quantity_clean",
        F.when(
            F.col("quantity").isNull() | (F.trim(F.col("quantity")) == ""),
            F.lit(None)
        ).otherwise(F.col("quantity").cast(IntegerType()))
    ) \
    .withColumn(
        "unit_price_clean",
        F.regexp_replace(F.col("unit_price"), "[^0-9.]", "").cast(DoubleType())
    ) \
    .withColumn(
        "total_revenue",
        F.when(
            F.col("quantity_clean").isNotNull() & F.col("unit_price_clean").isNotNull(),
            (F.col("quantity_clean") * F.col("unit_price_clean")).cast(DoubleType())
        ).otherwise(F.lit(None).cast(DoubleType()))
    )

# -------------------------------------------------------
# STEP 5: DATA QUALITY REPORT
# Count how many rows have each type of problem.
# We log this so you can see data quality over time.
# -------------------------------------------------------

quality = transformed_df.agg(
    F.count("*").alias("total"),
    F.count(F.when(F.col("date_clean").isNull(), 1)).alias("null_dates"),
    F.count(F.when(F.col("quantity_clean").isNull(), 1)).alias("null_quantities"),
    F.count(F.when(F.col("unit_price_clean").isNull(), 1)).alias("null_prices"),
    F.count(F.when(F.col("quantity_clean") <= 0, 1)).alias("bad_quantities"),
    F.count(F.when(F.col("total_revenue").isNull(), 1)).alias("null_revenue"),
).collect()[0]

logger.info("=== DATA QUALITY REPORT ===")
logger.info(f"Total rows: {quality['total']}")
logger.info(f"Null dates: {quality['null_dates']}")
logger.info(f"Null quantities: {quality['null_quantities']}")
logger.info(f"Null prices: {quality['null_prices']}")
logger.info(f"Negative/zero quantities: {quality['bad_quantities']}")
logger.info(f"Rows with no revenue: {quality['null_revenue']}")

# -------------------------------------------------------
# STEP 6: FILTER OUT BAD ROWS
# Remove rows that are too broken to be useful.
# We keep track of how many rows were dropped.
# -------------------------------------------------------

clean_df = transformed_df.filter(
    F.col("date_clean").isNotNull() &
    F.col("store_id_clean").isNotNull() &
    F.col("product_name_clean").isNotNull() &
    F.col("quantity_clean").isNotNull() &
    (F.col("quantity_clean") > 0) &
    F.col("unit_price_clean").isNotNull() &
    (F.col("unit_price_clean") > 0)
)

clean_count = clean_df.count()
dropped = quality['total'] - clean_count
logger.info(f"Clean rows: {clean_count}")
logger.info(f"Dropped rows: {dropped} ({dropped/quality['total']*100:.1f}%)")

# -------------------------------------------------------
# STEP 7: ADD TIME DIMENSION COLUMNS
# Extract year, month, day from date.
# Year and month become partition keys.
# Day of week is useful for "do weekends sell more?" analysis.
# -------------------------------------------------------

final_df = clean_df \
    .withColumn("year", F.year(F.col("date_clean"))) \
    .withColumn("month", F.month(F.col("date_clean"))) \
    .withColumn("day", F.dayofmonth(F.col("date_clean"))) \
    .withColumn("day_of_week", F.dayofweek(F.col("date_clean"))) \
    .withColumn("week_of_year", F.weekofyear(F.col("date_clean"))) \
    .withColumn("processed_at", F.current_timestamp())

# -------------------------------------------------------
# STEP 8: SELECT FINAL COLUMNS
# Drop all the original messy columns and intermediate
# _clean columns. Output only final, clean columns.
# -------------------------------------------------------

final_df = final_df.select(
    F.col("date_clean").alias("date"),
    F.col("store_id_clean").alias("store_id"),
    F.col("product_name_clean").alias("product_name"),
    F.col("category_clean").alias("category"),
    F.col("quantity_clean").alias("quantity"),
    F.col("unit_price_clean").alias("unit_price"),
    F.col("total_revenue"),
    F.col("cashier_id"),
    F.col("transaction_id"),
    F.col("year"),
    F.col("month"),
    F.col("day"),
    F.col("day_of_week"),
    F.col("week_of_year"),
    F.col("processed_at")
)

logger.info(f"Final output schema: {final_df.schema}")

# -------------------------------------------------------
# STEP 9: WRITE TO S3 AS PARQUET
# Write clean data to the processed bucket.
# partitionBy creates folders: year=2024/month=10/
# This makes Athena queries much faster.
# mode overwrite replaces existing data — safe to rerun.
# snappy compression reduces file size by ~60%.
# -------------------------------------------------------

processed_path = f"s3://{args['processed_bucket']}/sales/"

logger.info(f"Writing processed data to: {processed_path}")

final_df.write \
    .partitionBy("year", "month") \
    .mode("overwrite") \
    .option("compression", "snappy") \
    .parquet(processed_path)

logger.info("=== ETL Job Complete! ===")

# -------------------------------------------------------
# REQUIRED: Always end with job.commit()
# This saves the job bookmark so Glue knows which files
# were already processed and won't reprocess them next run.
# -------------------------------------------------------

job.commit()