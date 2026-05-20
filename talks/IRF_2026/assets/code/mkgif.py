from pathlib import Path
import imageio.v2 as imageio
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from datetime import date, timedelta

img_dir = Path("../ana475k")
it = img_dir.glob("ana475k_*.png")
images = [f for f in it]
frames = []

font = ImageFont.truetype("MapleMono-NF-Bold.ttf", 20)

start = date(2019, 10, 31)
current = start
for i, img_path in enumerate(images):
    img = Image.open(img_path).convert("RGB")
    draw = ImageDraw.Draw(img)
    current += timedelta(days=1)
    label = current.strftime("%Y-%m-%d")

    # ---- CUSTOM LABEL ----

    # Position
    x, y = 670, 570

    # Background box
    bbox = draw.textbbox((x, y), label, font=font)

    padding = 10
    draw.rectangle(
        (bbox[0] - padding, bbox[1] - padding, bbox[2] + padding, bbox[3] + padding),
        fill=(0, 0, 0),
    )

    # Draw text
    draw.text((x, y), label, fill="white", font=font)
    frames.append(np.array(img))

# Save GIF
imageio.mimsave("custom_labels.gif", frames, duration=0.4, loop=0)

print("GIF created")
