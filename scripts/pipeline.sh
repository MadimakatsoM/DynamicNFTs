#!/bin/bash

echo "🚀 Starting NFT pipeline..."

# Step 1: Go to images and upload
cd images || exit

echo "📤 Uploading images to IPFS..."
IMG_CID=$(ipfs add -r . | tail -n 1 | awk '{print $2}')

echo "✅ Images CID: $IMG_CID"

# Step 2: Update metadata
cd ../metadata || exit

echo "📝 Updating metadata..."

for file in *.json; do
  num=$(basename "$file" .json)
  sed -i "s|\"image\": \".*\"|\"image\": \"ipfs://$IMG_CID/$num.png\"|" "$file"
done

# Step 3: Upload metadata
echo "📤 Uploading metadata to IPFS..."
META_CID=$(ipfs add -r . | tail -n 1 | awk '{print $2}')

echo "✅ Metadata CID: $META_CID"

# Step 4: Save CID for contract
echo $META_CID > ../contract/baseURI.txt

echo "🎉 Pipeline complete!"
