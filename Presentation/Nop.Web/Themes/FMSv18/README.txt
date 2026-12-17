FMS theme for nopCommerce 4.90
==============================

Install and update
  nopCommerce 4.90 will not accept an upload whose theme name is already installed, and the admin cannot
  delete themes. So every release has its own name: FMSv2, FMSv3, ... (zip FMS-theme-v2.zip, ...).
  1. Admin > Configuration > Local plugins > "Upload plugin or theme", choose the new zip.
     The site restarts after the upload.
  2. Admin > Configuration > Settings > General settings > Store theme: select the new version
     ("FMS (v3, date)"), Save.
  3. Hard-refresh the browser. Older versions stay in the theme list, unused; they can be removed later by
     whoever has file access (delete Themes/FMSv1 etc. on the server).
  Nothing in the theme depends on its folder name, so renaming is safe.

Store settings the theme is designed around
  Catalog settings
    - Show SKU on catalog pages: ON
    - Show SKU on product details page: ON
    - Filter levels (Shop by motorcycle, built into 4.90, no plugin needed):
      Admin > Configuration > Settings > Filter level settings: Enabled, "Display on home page" ON,
      "Display on product details page" ON. Then Catalog > Filter level values: add each bike
      (Make / Model / Years) and attach the products that fit it. With filter levels off, /search-ymm
      redirects to the homepage and the homepage panel is hidden.
  Filter level names (Admin > Configuration > Languages > English > String resources)
    - Enums.Nop.Core.Domain.FilterLevels.FilterLevelEnum.FilterLevel1 = Make
    - Enums.Nop.Core.Domain.FilterLevels.FilterLevelEnum.FilterLevel2 = Model
    - Enums.Nop.Core.Domain.FilterLevels.FilterLevelEnum.FilterLevel3 = Years
    - Search.FilterLevelValues = Shop by motorcycle
  Suggested off for this audience: product compare, wishlist, homepage polls, sample news.

What the theme adds
  - Shop by motorcycle panel on the homepage (nopCommerce 4.90 filter levels), "Compatible with" table on products.
  - Estimate Builder: footer link to the My Estimates plugin (/estimate), shown only when that plugin is installed and enabled. The plugin adds its
    own "My Estimates" header link; its "Add To Estimate" block on product pages is restyled to match.
  - Parts builders: header, homepage tile and footer links to the Guided Builder plugin (/builders), shown only
    when it is installed and enabled. Without it the homepage tile points to Shop by motorcycle.
  - Long category menus collapse their overflow into a "More" dropdown on desktop.

Logo
  With no logo uploaded the header shows an "FMS Accessories" wordmark. If you upload a logo (Admin > Settings > General),
  use a white or light version: the header bar is navy.

Files
  Views/Home/Index.cshtml                         homepage layout
  Views/Shared/_Header.cshtml, _ProductBox.cshtml, Head.cshtml
  Views/Shared/Components/{Footer,HeaderLinks,Logo,FilterLevelValueSearch}/Default.cshtml
  Content/css/styles.css   DefaultClean 4.90.8 layout rules recolored to FMS tokens, then the FMS layer
  Content/js/fms.js        menu overflow, Estimate Builder link de-duplication
  Content/fonts            Overpass, Public Sans, Overpass Mono (SIL Open Font License, OFL.txt)
