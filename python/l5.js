const r = String.raw;
const EMP = 'FirstName,LastName,YearOfBirth,Salary,Bonus\nJohn,Doe,1990,50000,5000\nJane,Smith,1985,60000,4000\nAlice,Johnson,1992,55000,3000\n';
const SALES = 'Region,Product,Units,Price\nNorth,Pen,120,10\nSouth,Pen,80,10\nNorth,Book,30,250\nEast,Bag,15,800\nSouth,Book,45,250\nEast,Pen,60,10\n';
const CITIES = 'State,City,Population\nCalifornia,Chico,101475\nCalifornia,Fresno,542107\nTexas,Austin,961855\nCalifornia,Chico,101475\nTexas,Dallas,1304379\n';
export default [
{
  id: 'csv', short: 'CSV module', title: 'CSV files with the csv module', covers: 'CSV & Parquet · CSV (slides 4–9): csv.reader, csv.writer, writerow, writerows, newline=\'\', DictReader / DictWriter',
  steps: [
    { kind: 'concept', title: 'Reading with csv.reader', src: 'slides 6–7',
      say: `<code>csv.reader</code> gives each row as a <b>list of strings</b>, even the numbers. <code>next(reader)</code> takes the header row off first.`,
      code: r`import csv
with open("employee_data.csv", "r") as f:
    reader = csv.reader(f)
    header = next(reader)          # the first row
    print(header)
    for row in reader:
        print(row, type(row[3]))   # '50000' is a str
        print(row[0], int(row[3]) + int(row[4]))`, files: { 'employee_data.csv': EMP },
      trap: `<code>row[3] + row[4]</code> joins the text <code>'500005000'</code>. Convert with <code>int()</code> first.` },
    { kind: 'concept', title: 'Writing with csv.writer, and DictReader', src: 'slides 8–9',
      say: `Open the file with <code>newline=''</code> when writing (otherwise Windows adds blank lines). <code>writerow()</code> writes one row, <code>writerows()</code> a list of rows. <code>DictReader</code> gives each row as a dict keyed by the header.`,
      code: r`import csv
data = [["Name", "Score"], ["Asha", 91], ["Ravi", 78]]
with open("scores.csv", "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerows(data)                # many rows
    writer.writerow(["Meena", 85])        # one row
print(open("scores.csv").read())

with open("scores.csv") as f:
    for row in csv.DictReader(f):
        print(row["Name"], row["Score"])`,
    },
    { title: 'Print the CSV as a table', lvl: 'Easy', src: 'slide 7',
      task: `Read <code>employee_data.csv</code> with <code>csv.reader</code> and print each employee as <code>FirstName LastName: Salary</code> (skip the header).`, example: 'John Doe: 50000\nJane Smith: 60000\nAlice Johnson: 55000',
      starter: r`import csv`, answer: r`import csv
with open("employee_data.csv") as f:
    reader = csv.reader(f)
    next(reader)
    for row in reader:
        print(f"{row[0]} {row[1]}: {row[3]}")`, check: { kind: 'out', files: { 'employee_data.csv': EMP } }, must: [[r`csv\.reader`, 'Uses csv.reader']] },
    { title: 'Total salary bill', lvl: 'Easy', src: 'slide 7',
      task: `Print the total of Salary + Bonus for all employees as <code>Total: n</code>.`,
      starter: r`import csv`, answer: r`import csv
total = 0
with open("employee_data.csv") as f:
    reader = csv.reader(f)
    next(reader)
    for row in reader:
        total += int(row[3]) + int(row[4])
print("Total:", total)`, check: { kind: 'out', files: { 'employee_data.csv': EMP } } },
    { title: 'Write a CSV with writerows', lvl: 'Easy', src: 'slide 9',
      task: `Write <code>products.csv</code> with the header <code>id,name,price</code> and the three rows from the list. Use <code>csv.writer</code> and <code>writerows</code>.`,
      starter: r`import csv
rows = [[1, "Pen", 10], [2, "Book", 250], [3, "Bag", 800]]`, answer: r`import csv
rows = [[1, "Pen", 10], [2, "Book", 250], [3, "Bag", 800]]
with open("products.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["id", "name", "price"])
    w.writerows(rows)`, check: { kind: 'file', outfiles: ['products.csv'] }, must: [[r`writerows\(`, 'Uses writerows()'], [r`newline\s*=\s*['"]{2}`, "Opens with newline=''"]] },
    { title: 'Units by region with DictReader', lvl: 'Medium', src: 'slide 7 + DictReader',
      task: `Read <code>sales.csv</code> with <code>csv.DictReader</code> and print total units for each region, in the order each region first appears, as <code>Region: units</code>.`,
      starter: r`import csv`, answer: r`import csv
totals = {}
with open("sales.csv") as f:
    for row in csv.DictReader(f):
        totals[row["Region"]] = totals.get(row["Region"], 0) + int(row["Units"])
for region, units in totals.items():
    print(f"{region}: {units}")`, check: { kind: 'out', files: { 'sales.csv': SALES } }, must: [[r`DictReader`, 'Uses csv.DictReader']] },
    { title: 'Filter rows into a new CSV', lvl: 'Medium', src: 'slides 7–9',
      task: `Write <code>pens.csv</code> containing the header and only the rows of <code>sales.csv</code> where Product is <code>Pen</code>.`,
      starter: r`import csv`, answer: r`import csv
with open("sales.csv") as src, open("pens.csv", "w", newline="") as dst:
    reader = csv.reader(src)
    writer = csv.writer(dst)
    writer.writerow(next(reader))
    for row in reader:
        if row[1] == "Pen":
            writer.writerow(row)`, check: { kind: 'file', outfiles: ['pens.csv'], files: { 'sales.csv': SALES } } },
    { title: 'Add a computed column', lvl: 'Tricky', src: 'slides 7–9',
      task: `Write <code>sales_total.csv</code>: all columns of <code>sales.csv</code> plus a new column <code>Revenue</code> = Units × Price. Use <code>DictReader</code> and <code>DictWriter</code>.`,
      starter: r`import csv`, answer: r`import csv
with open("sales.csv") as src, open("sales_total.csv", "w", newline="") as dst:
    reader = csv.DictReader(src)
    writer = csv.DictWriter(dst, fieldnames=reader.fieldnames + ["Revenue"])
    writer.writeheader()
    for row in reader:
        row["Revenue"] = int(row["Units"]) * int(row["Price"])
        writer.writerow(row)`, check: { kind: 'file', outfiles: ['sales_total.csv'], files: { 'sales.csv': SALES } }, must: [[r`DictWriter`, 'Uses csv.DictWriter']],
      hints: ['<code>csv.DictWriter(f, fieldnames=[...])</code>, then <code>writeheader()</code>.', '<code>reader.fieldnames</code> is the header list.'] },
  ],
},
{
  id: 'pandas', short: 'pandas & Parquet', title: 'pandas and Parquet', covers: 'CSV & Parquet · Parquet (slides 10–11): pd.read_csv, df.to_parquet, pd.read_parquet with filters, head(), describe(); columnar storage',
  steps: [
    { kind: 'concept', title: 'CSV → DataFrame → Parquet', src: 'slide 11',
      say: `pandas reads a CSV into a <b>DataFrame</b> (a table). <code>to_parquet</code> saves it in Parquet, a binary <b>columnar</b> format with compression and a stored schema; it needs an engine such as <code>pyarrow</code>. The first run loads pandas, so it takes a few seconds.`,
      code: r`import pandas as pd
df = pd.read_csv("cities.csv")
print(df.head())             # first 5 rows
print(df.dtypes)             # each column keeps its type
df.to_parquet("cities.parquet", index=False)
back = pd.read_parquet("cities.parquet")
print(back.shape)
print(back.describe())       # count, mean, std, min, max…`, files: { 'cities.csv': CITIES },
    },
    { kind: 'concept', title: 'Reading only what you need', src: 'slide 11 (filters)',
      say: `Because Parquet stores each column separately, you can read only some columns (<code>columns=</code>) and filter rows while reading (<code>filters=</code>, a list of <code>(column, op, value)</code> tuples combined with AND).`,
      code: r`import pandas as pd
pd.read_csv("cities.csv").to_parquet("cities.parquet")
chico = pd.read_parquet("cities.parquet", filters=[("State", "=", "California"), ("City", "=", "Chico")])
print(chico)
big = pd.read_parquet("cities.parquet", columns=["City", "Population"], filters=[("Population", ">", 500000)])
print(big)`, files: { 'cities.csv': CITIES },
      trap: `the slide prints <code>df</code> after filtering. To see the filtered rows, print the variable that holds the result.` },
    { kind: 'concept', title: 'Columns, new columns and filtering in pandas', src: 'Activity 1 (slides 13–14)',
      say: `Select a column with <code>df["Col"]</code>, several with <code>df[["A", "B"]]</code>. Make a new column from others. Filter rows with a condition inside <code>df[...]</code>.`,
      code: r`import pandas as pd
df = pd.read_csv("employee_data.csv")
df["FullName"] = df["FirstName"] + " " + df["LastName"]
df["Age"] = 2026 - df["YearOfBirth"]
df["UpdatedSalary"] = df["Salary"] + df["Bonus"]
print(df[["FullName", "Age", "UpdatedSalary"]])
print(df[df["Salary"] > 52000]["FullName"].tolist())
print(df["Salary"].mean(), df["Bonus"].sum(), len(df))`, files: { 'employee_data.csv': EMP } },
    { title: 'CSV to Parquet', lvl: 'Easy', src: 'slide 11',
      task: `Read <code>cities.csv</code> with pandas and save it as <code>cities.parquet</code>. Then read the Parquet file back and print its number of rows.`,
      starter: r`import pandas as pd`, answer: r`import pandas as pd
df = pd.read_csv("cities.csv")
df.to_parquet("cities.parquet")
print(len(pd.read_parquet("cities.parquet")))`, check: { kind: 'file', compare_out: true, outfiles: ['cities.parquet'], files: { 'cities.csv': CITIES } }, must: [[r`to_parquet\(`, 'Uses to_parquet()'], [r`read_parquet\(`, 'Uses read_parquet()']] },
    { title: 'Filter while reading Parquet', lvl: 'Medium', src: 'slide 11 (filters)',
      task: `<code>cities.parquet</code> is made for you on the first line. Read it with <code>filters=</code> to get only the California rows, and print the <code>City</code> values as a list.`,
      starter: r`import pandas as pd
pd.read_csv("cities.csv").to_parquet("cities.parquet")
`, answer: r`import pandas as pd
pd.read_csv("cities.csv").to_parquet("cities.parquet")
ca = pd.read_parquet("cities.parquet", filters=[("State", "=", "California")])
print(ca["City"].tolist())`, check: { kind: 'out', files: { 'cities.csv': CITIES } }, must: [[r`filters\s*=`, 'Uses filters=']],
      hints: ['<code>filters=[("State", "=", "California")]</code>', '<code>df["City"].tolist()</code> turns a column into a list.'] },
    { title: 'Drop duplicates and summarise', lvl: 'Medium', src: 'slide 11 (head/describe)',
      task: `Read <code>cities.csv</code>, remove duplicate rows, and print two lines: the number of rows left, and the mean population rounded to 0 decimals as an int.`,
      starter: r`import pandas as pd`, answer: r`import pandas as pd
df = pd.read_csv("cities.csv").drop_duplicates()
print(len(df))
print(int(round(df["Population"].mean())))`, check: { kind: 'out', files: { 'cities.csv': CITIES } }, hints: ['<code>df.drop_duplicates()</code> returns a new DataFrame.'] },
    { title: 'Revenue by region with groupby', lvl: 'Medium', src: 'pandas basics',
      task: `From <code>sales.csv</code>, add <code>Revenue = Units * Price</code>, then print total revenue per region sorted from highest to lowest, as <code>Region revenue</code> lines.`, example: 'East 12600\nSouth 12050\nNorth 8700',
      starter: r`import pandas as pd`, answer: r`import pandas as pd
df = pd.read_csv("sales.csv")
df["Revenue"] = df["Units"] * df["Price"]
totals = df.groupby("Region")["Revenue"].sum().sort_values(ascending=False)
for region, rev in totals.items():
    print(region, rev)`, check: { kind: 'out', files: { 'sales.csv': SALES } }, hints: ['<code>df.groupby("Region")["Revenue"].sum()</code>', 'Then <code>.sort_values(ascending=False)</code> and loop with <code>.items()</code>.'] },
    { title: 'Read only some columns', lvl: 'Easy', src: 'slide 10 (columnar)',
      task: `Save <code>sales.csv</code> as <code>sales.parquet</code>, then read back <b>only</b> the <code>Product</code> and <code>Units</code> columns with <code>columns=</code> and print the list of column names.`,
      starter: r`import pandas as pd`, answer: r`import pandas as pd
pd.read_csv("sales.csv").to_parquet("sales.parquet")
df = pd.read_parquet("sales.parquet", columns=["Product", "Units"])
print(list(df.columns))`, check: { kind: 'out', files: { 'sales.csv': SALES } }, must: [[r`columns\s*=`, 'Uses columns=']] },
  ],
},
];
export { EMP };
