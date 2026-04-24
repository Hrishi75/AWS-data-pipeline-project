import csv
import random
from datetime import date, timedelta
import os

products = [
    ("Coca Cola 500ml", "Beverages", 20.00),
    ("Pepsi 500ml", "Beverages", 18.00),
    ("Lay's Chips Classic", "Snacks", 30.00),
    ("Kurkure Masala", "Snacks", 20.00),
    ("Bread Wholegrain", "Bakery", 45.00),
    ("Milk 1L", "Dairy", 60.00),
    ("Amul Butter 100g", "Dairy", 55.00),
    ("Maggi 2 Minute", "Instant Food", 14.00),
    ("Parle-G Biscuits", "Biscuits", 10.00),
    ("Dettol Soap", "Personal Care", 45.00),
]

stores = ["STORE_001", "STORE_002", "STORE_003"]

cashiers = ["C001", "C002", "C003", "C004", "C005"]

os.makedirs("sample_data", exist_ok=True)

def generate_csv(store_id, sale_date):
    filename = f"sample_data/{store_id}_{sale_date.strftime('%Y%m%d')}.csv"
    
    rows = []
    num_transactions = random.randint(50, 150)
    
    for txn_num in range(num_transactions):
        txn_id = f"TXN_{store_id}_{sale_date.strftime('%Y%m%d')}_{txn_num:04d}"
        cashier = random.choice(cashiers)
        num_items = random.randint(1, 5)
        
        for _ in range(num_items):
            product = random.choice(products)
            quantity = random.randint(1, 10)
            
            # Introduce some data quality issues randomly
            if random.random() < 0.02:  # 2% missing quantity
                quantity = ""
            
            if random.random() < 0.01:  # 1% wrong product name format
                product_name = product[0].lower().replace(" ", "_")
            else:
                product_name = product[0]
            
            rows.append({
                "date": sale_date.strftime("%Y-%m-%d"),
                "store_id": store_id,
                "product_name": product_name,
                "category": product[1],
                "quantity": quantity,
                "unit_price": product[2],
                "cashier_id": cashier,
                "transaction_id": txn_id
            })
    
    with open(filename, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=[
            "date", "store_id", "product_name", "category",
            "quantity", "unit_price", "cashier_id", "transaction_id"
        ])
        writer.writeheader()
        writer.writerows(rows)
    
    print(f"Created: {filename} with {len(rows)} rows")

# Generate data for the last 3 days for all stores
for days_ago in range(3, 0, -1):
    sale_date = date.today() - timedelta(days=days_ago)
    for store in stores:
        generate_csv(store, sale_date)

print("Done! Check the sample_data/ folder")