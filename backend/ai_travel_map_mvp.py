import argparse
import csv
import random
import simplekml

def generate_dummy_data(city, country, categories, limit):
    """Generates dummy points of interest for a given city and categories."""
    data = []
    for i in range(limit):
        data.append({
            "Name": f"{random.choice(categories)} Spot {i+1}",
            "Description": f"A nice place in {city}, {country}",
            "Latitude": round(random.uniform(-90, 90), 6),
            "Longitude": round(random.uniform(-180, 180), 6)
        })
    return data

def create_csv(filename, data):
    """Creates a CSV file from a list of dictionaries."""
    with open(filename, "w", newline="", encoding="utf-8") as csvfile:
        fieldnames = ["Name", "Description", "Latitude", "Longitude"]
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(data)

def create_kml(filename, data):
    """Creates a KML file from a list of dictionaries."""
    kml = simplekml.Kml()
    for item in data:
        kml.newpoint(name=item["Name"],
                     description=item["Description"],
                     coords=[(item["Longitude"], item["Latitude"])])
    kml.save(filename)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate a travel map.")
    parser.add_argument("--city", required=True, help="The city for the map.")
    parser.add_argument("--country", required=True, help="The country for the map.")
    parser.add_argument("--categories", nargs="+", required=True, help="A list of categories.")
    parser.add_argument("--limit", type=int, required=True, help="The number of locations to generate.")
    args = parser.parse_args()

    base_filename = f"{args.city.replace(' ', '_')}_{args.country.replace(' ', '_')}_map"
    csv_filename = f"{base_filename}.csv"
    kml_filename = f"{base_filename}.kml"

    dummy_data = generate_dummy_data(args.city, args.country, args.categories, args.limit)

    create_csv(csv_filename, dummy_data)
    create_kml(kml_filename, dummy_data)

    print(f"Generated {csv_filename} and {kml_filename}")
