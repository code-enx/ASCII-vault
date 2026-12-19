import json, os, subprocess
import cairo
import numpy as np

SITE_PUBLIC = '/home/enx/Github/laptop-ascii-wallpapers/public'
POSTERS_DIR = os.path.join(SITE_PUBLIC, 'posters')
LAPTOP_VIDEOS_DIR = '/home/enx/Videos/laptop_logos'
ROOT_VIDEOS_DIR = '/home/enx/Videos'
MASKS_DIR = '/home/enx/Videos/asus-tuf-intro/masks'

os.makedirs(POSTERS_DIR, exist_ok=True)

BRAND_META = {
    'asus':                    ('ASUS TUF (Crimson Center)',      'ASUS',     'Gaming',    'Red',   '#ff1e1e', 'Cyber Rain + Energy Sweep'),
    'asus_tuf_logo_1':         ('ASUS TUF Winged Crest',          'ASUS',     'Gaming',    'Amber', '#ffaf1e', 'Cyber Rain + Energy Sweep'),
    'asus_rog_logo_texty':     ('ASUS ROG Wordmark',              'ASUS',     'Gaming',    'Red',   '#ff193c', 'Cyber Rain + Energy Sweep'),
    'auss_rog_logo':           ('ASUS ROG Eye',                   'ASUS',     'Gaming',    'Red',   '#ff193c', 'Cyber Rain + Energy Sweep'),
    'acer_logo':               ('Acer Classic',                   'Acer',     'Ultrabook', 'Green', '#82ff28', 'Cyber Rain + Energy Sweep'),
    'acer_nitro':              ('Acer Nitro',                     'Acer',     'Gaming',    'Red',   '#ff2337', 'Cyber Rain + Energy Sweep'),
    'acer_predator':           ('Acer Predator',                  'Acer',     'Gaming',    'Blue',  '#46dcff', 'Cyber Rain + Energy Sweep'),
    'alienware':               ('Alienware',                      'Dell',     'Gaming',    'Blue',  '#37ebff', 'Cyber Rain + Energy Sweep'),
    'aorus_logo':              ('Gigabyte AORUS',                 'Gigabyte', 'Gaming',    'Amber', '#ff8219', 'Cyber Rain + Energy Sweep'),
    'apple_logo':              ('Apple MacBook',                  'Apple',    'Ultrabook', 'Blue',  '#8ce1ff', 'Cyber Rain + Energy Sweep'),
    'dell_logo':               ('Dell',                           'Dell',     'Ultrabook', 'Blue',  '#3cc3ff', 'Cyber Rain + Energy Sweep'),
    'gigabyte_logo':           ('Gigabyte',                       'Gigabyte', 'Gaming',    'Blue',  '#37beff', 'Cyber Rain + Energy Sweep'),
    'hp_logo':                 ('HP Spectre / Envy',              'HP',       'Ultrabook', 'Blue',  '#55d2ff', 'Cyber Rain + Energy Sweep'),
    'hp_logo_lod':             ('HP Classic Circle',              'HP',       'Ultrabook', 'Blue',  '#3cb9ff', 'Cyber Rain + Energy Sweep'),
    'hp_omen':                 ('HP OMEN',                        'HP',       'Gaming',    'Red',   '#ff2846', 'Cyber Rain + Energy Sweep'),
    'legion_logo':             ('Lenovo Legion',                  'Lenovo',   'Gaming',    'Blue',  '#4bdcff', 'Cyber Rain + Energy Sweep'),
    'lenovo_logo':             ('Lenovo',                         'Lenovo',   'Ultrabook', 'Red',   '#ff2337', 'Cyber Rain + Energy Sweep'),
    'loq_logo':                ('Lenovo LOQ',                     'Lenovo',   'Gaming',    'Blue',  '#5adcff', 'Cyber Rain + Energy Sweep'),
    'msi_logo':                ('MSI Dragon Shield',              'MSI',      'Gaming',    'Red',   '#ff1928', 'Cyber Rain + Energy Sweep'),
    'razer_laptop_logo_icon':  ('Razer Triple-Snake',             'Razer',    'Gaming',    'Green', '#1eff55', 'Cyber Rain + Energy Sweep'),
    'thinkpad':                ('Lenovo ThinkPad',                'Lenovo',   'Ultrabook', 'Red',   '#ff2d3c', 'Cyber Rain + Energy Sweep'),
    'victus_logo':             ('HP Victus',                      'HP',        'Gaming',    'Blue',  '#5fd7ff', 'Cyber Rain + Energy Sweep'),
    'framework_logo':          ('Framework Laptop',               'Framework', 'Ultrabook', 'Amber', '#ff8223', 'Cyber Rain + Energy Sweep'),
    'surface_logo':            ('Microsoft Surface',              'Microsoft', 'Ultrabook', 'Blue',  '#4bc8ff', 'Cyber Rain + Energy Sweep'),
    'samsung_logo':            ('Samsung Galaxy Book',            'Samsung',   'Ultrabook', 'Blue',  '#41afff', 'Cyber Rain + Energy Sweep'),
    'lg_logo':                 ('LG gram',                        'LG',        'Ultrabook', 'Red',   '#ff2d5f', 'Cyber Rain + Energy Sweep'),
    'huawei_logo':             ('Huawei MateBook',                'Huawei',    'Ultrabook', 'Red',   '#ff2837', 'Cyber Rain + Energy Sweep'),
}

SPECIAL_EDITIONS = [
    {
        'id': 'asus-tuf-cyberpunk-intro-4k60',
        'file': 'asus-tuf-cyberpunk-intro-4k60.mp4',
        'source_dir': 'root',
        'title': 'ASUS TUF — Panel Split & Matrix Surge',
        'brand': 'ASUS',
        'category': 'Signature',
        'color_group': 'Red',
        'accent': '#ff0000',
        'style': 'Matrix Rain + 5-Panel Split + Stream Reversal',
        'poster_frame': 650,
        'tags': 'asus tuf red crimson matrix panel split glitch data stream 4k 60fps',
    },
    {
        'id': 'asus-tuf-light-blue-dissolve-4k60',
        'file': 'asus-tuf-light-blue-dissolve-4k60.mp4',
        'source_dir': 'root',
        'title': 'ASUS TUF — Ice Blue Center Dissolve',
        'brand': 'ASUS',
        'category': 'Signature',
        'color_group': 'Blue',
        'accent': '#6ee2ff',
        'style': 'Smooth Radial Dissolve In & Out',
        'poster_frame': 270,
        'tags': 'asus tuf light blue cyan ice dissolve loop center 4k 60fps',
    },
    {
        'id': 'asus-tuf-light-blue-left25-4k60',
        'file': 'asus-tuf-light-blue-left25-4k60.mp4',
        'source_dir': 'root',
        'title': 'ASUS TUF — Ice Blue Left-25% Minimal',
        'brand': 'ASUS',
        'category': 'Signature',
        'color_group': 'Blue',
        'accent': '#6ee2ff',
        'style': 'Left-25% Aligned Dissolve (Clean Desktop)',
        'poster_frame': 270,
        'tags': 'asus tuf light blue left 25% dissolve clean desktop 4k 60fps',
    },
    {
        'id': 'asus-tuf-light-blue-left25-backdrop-4k60',
        'file': 'asus-tuf-light-blue-left25-backdrop-4k60.mp4',
        'source_dir': 'root',
        'title': 'ASUS TUF — Ice Blue Left-25% + Backdrop',
        'brand': 'ASUS',
        'category': 'Signature',
        'color_group': 'Blue',
        'accent': '#6ee2ff',
        'style': 'Left-25% Dissolve + Faded Center Watermark',
        'poster_frame': 270,
        'tags': 'asus tuf light blue left 25% backdrop watermark center 4k 60fps',
    },
]

catalog = []

def probe_video(path):
    out = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries',
        'stream=width,height,r_frame_rate,duration', '-of', 'csv=p=0', path
    ]).decode().strip().split(',')
    w, h = int(out[0]), int(out[1])
    fps_parts = out[2].split('/')
    fps = int(round(int(fps_parts[0]) / float(fps_parts[1])))
    dur = float(out[3])
    return w, h, fps, dur

def make_poster(video_path, frame_idx, out_jpg):
    subprocess.run([
        'ffmpeg', '-y', '-loglevel', 'error',
        '-i', video_path,
        '-vf', f'select=eq(n\\,{frame_idx}),scale=960:540',
        '-vframes', '1', '-q:v', '3', out_jpg
    ], check=True)

# 1. Special TUF editions (if present in Videos/)
for sp in SPECIAL_EDITIONS:
    vpath = os.path.join(ROOT_VIDEOS_DIR, sp['file'])
    if not os.path.exists(vpath):
        continue
    w, h, fps, dur = probe_video(vpath)
    sz_bytes = os.path.getsize(vpath)
    poster_name = f"{sp['id']}.jpg"
    make_poster(vpath, sp['poster_frame'], os.path.join(POSTERS_DIR, poster_name))
    catalog.append({
        'id': sp['id'],
        'title': sp['title'],
        'brand': sp['brand'],
        'category': sp['category'],
        'colorGroup': sp['color_group'],
        'accent': sp['accent'],
        'style': sp['style'],
        'width': w,
        'height': h,
        'fps': fps,
        'duration': round(dur, 1),
        'sizeBytes': sz_bytes,
        'sizeLabel': f"{sz_bytes / (1024*1024):.1f} MB",
        'videoUrl': f"/media/root/{sp['file']}",
        'downloadUrl': f"/media/root/{sp['file']}?download=1",
        'posterUrl': f"/posters/{poster_name}",
        'filename': sp['file'],
        'tags': sp['tags'],
        'featured': True,
    })

# 2. All 22 laptop_logos
for fname in sorted(os.listdir(LAPTOP_VIDEOS_DIR)):
    if not fname.endswith('.mp4'):
        continue
    slug = os.path.splitext(fname)[0]
    vpath = os.path.join(LAPTOP_VIDEOS_DIR, fname)
    w, h, fps, dur = probe_video(vpath)
    sz_bytes = os.path.getsize(vpath)
    title, brand, cat, cgrp, accent, style = BRAND_META.get(
        slug, (slug.replace('_', ' ').title(), slug.title(), 'Gaming', 'Blue', '#55d2ff', 'Cyber Rain + Energy Sweep')
    )
    poster_name = f"{slug}.jpg"
    make_poster(vpath, 170, os.path.join(POSTERS_DIR, poster_name))
    catalog.append({
        'id': slug,
        'title': title,
        'brand': brand,
        'category': cat,
        'colorGroup': cgrp,
        'accent': accent,
        'style': style,
        'width': w,
        'height': h,
        'fps': fps,
        'duration': round(dur, 1),
        'sizeBytes': sz_bytes,
        'sizeLabel': f"{sz_bytes / (1024*1024):.1f} MB",
        'videoUrl': f"/videos/{fname}",
        'downloadUrl': f"/videos/{fname}",
        'posterUrl': f"/posters/{poster_name}",
        'filename': fname,
        'tags': f"{title.lower()} {brand.lower()} {cat.lower()} {cgrp.lower()} {slug.replace('_', ' ')} ascii 4k 60fps",
        'featured': slug in ('asus', 'auss_rog_logo', 'alienware', 'razer_laptop_logo_icon', 'acer_predator', 'msi_logo'),
    })

with open(os.path.join(SITE_PUBLIC, 'catalog.json'), 'w') as fp:
    json.dump(catalog, fp, indent=2)
print(f"Generated catalog.json with {len(catalog)} videos and posters!")

# 3. Build interactive Hero Canvas ASCII shapes from 6 masks
HERO_BRANDS = [
    ('ASUS TUF',    'asus.png',                   '#ff2222'),
    ('ROG',         'auss_rog_logo.png',          '#ff1e42'),
    ('ALIENWARE',   'alienware.png',              '#37ebff'),
    ('RAZER',       'razer_laptop_logo_icon.png', '#1eff55'),
    ('PREDATOR',    'acer_predator.png',          '#46dcff'),
    ('OMEN',        'hp_omen.png',                '#ff2846'),
]

hero_shapes = []
for label, mask_file, color in HERO_BRANDS:
    surf = cairo.ImageSurface.create_from_png(os.path.join(MASKS_DIR, mask_file))
    mw, mh = surf.get_width(), surf.get_height()
    bgra = np.frombuffer(surf.get_data(), dtype=np.uint8).reshape((mh, mw, 4))
    fg = bgra[:, :, 0] > 128

    # Fit inside normalized [-1..1] x [-1..1] grid of ~58x44 aspect-preserving cells
    cols = 56
    rows = max(14, int(round(cols * (mh / float(mw)) * 0.62))) # monospace char aspect ~0.62
    if rows > 46:
        rows = 46
        cols = max(16, int(round(rows * (mw / float(mh)) / 0.62)))

    pts = []
    for r in range(rows):
        y0 = int(np.floor(r * mh / float(rows)))
        y1 = min(mh, max(y0 + 1, int(np.ceil((r + 1) * mh / float(rows)))))
        for c in range(cols):
            x0 = int(np.floor(c * mw / float(cols)))
            x1 = min(mw, max(x0 + 1, int(np.ceil((c + 1) * mw / float(cols)))))
            if fg[y0:y1, x0:x1].mean() >= 0.42:
                # Normalized coordinates centered at (0,0)
                nx = (c - (cols - 1) * 0.5) / 28.0
                ny = (r - (rows - 1) * 0.5) / 28.0 * 1.61
                pts.append([round(nx, 3), round(ny, 3)])
    hero_shapes.append({'label': label, 'color': color, 'points': pts})
    print(f"Hero shape {label:12s}: {len(pts)} ASCII nodes ({cols}x{rows})")

with open(os.path.join(SITE_PUBLIC, 'hero-shapes.json'), 'w') as fp:
    json.dump(hero_shapes, fp)
print("Saved hero-shapes.json")
