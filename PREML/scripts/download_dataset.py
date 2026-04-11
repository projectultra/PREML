import os
import requests
from tqdm import tqdm

DATASET_FILES = [
    "5x127x127_testing_with_morphology.csv",
    "5x127x127_testing_with_morphology.hdf5",
    "5x127x127_training_with_morphology.csv",
    "5x127x127_training_with_morphology.hdf5",
    "5x127x127_validation_with_morphology.csv",
    "5x127x127_validation_with_morphology.hdf5",
    "5x64x64_testing_with_morphology.hdf5",
    "5x64x64_training_with_morphology.hdf5",
    "5x64x64_validation_with_morphology.hdf5",
]

BASE_URL = "https://zenodo.org/records/13878122/files/{}?download=1"

def download_file(url, out_path):
    response = requests.get(url, stream=True)
    response.raise_for_status()
    total_size = int(response.headers.get('content-length', 0))
    
    # Define block size
    block_size = 1024 * 1024 * 16  # 16 MB
    
    with open(out_path, 'wb') as file, tqdm(
        total=total_size, unit='iB', unit_scale=True, desc=os.path.basename(out_path)
    ) as pbar:
        for data in response.iter_content(block_size):
            pbar.update(len(data))
            file.write(data)

def main():
    target_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
    os.makedirs(target_dir, exist_ok=True)
    
    print(f"Downloading dataset to {target_dir}...")
    
    for filename in DATASET_FILES:
        url = BASE_URL.format(filename)
        out_path = os.path.join(target_dir, filename)
        
        if os.path.exists(out_path):
            print(f"File {filename} already exists, skipping...")
            continue
            
        try:
            download_file(url, out_path)
            print(f"Successfully downloaded {filename}")
        except Exception as e:
            print(f"Error downloading {filename}: {e}")

if __name__ == "__main__":
    main()
