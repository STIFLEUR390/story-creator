# Logo et icônes (STO-47)

Logo retenu : oiseau huppe stylisé (clin d'œil au conte Makeda), palette ocre / terracotta / indigo profond, généré le 2026-12-15 via FreeLLMAPI (`generate_image`, 1024×1024, 4 variantes), fond crème détouré en transparence (variante 2).

## Pipeline de régénération

1. Générer 3–4 variantes 1024×1024 avec le prompt :

   > Minimalist mascot logo, stylized hoopoe bird silhouette with a crown crest forming a play triangle, ochre #D9A14A and terracotta #B5502F with deep indigo #1F2A5A accents, flat vector, solid cream background, centered, generous margins, no text, no watermark, legible at 32px.

2. Détourer le fond crème (`srgb(253,242,214)`) et forcer RGBA 8 bits :

   ```bash
   magick variante.png -fuzz 9% -transparent "srgb(253,242,214)" -alpha on -depth 8 PNG32:app-icon.png
   ```

3. Décliner les icônes Tauri (les dossiers mobiles android/ios générés sont supprimés, l'app est desktop) :

   ```bash
   bunx tauri icon app-icon.png
   rm -rf src-tauri/icons/android src-tauri/icons/ios
   magick app-icon.png -resize 256x256 public/logo.png
   magick app-icon.png -resize 64x64 public/favicon.png
   ```

4. Vérifier `bundle.icon` dans `src-tauri/tauri.conf.json` (PNG, ICO, ICNS, Square*/StoreLogo Windows), l'icône du desktop AppImage (`~/AppImages/.icons/storycreator`) et le rendu à 32 px.
