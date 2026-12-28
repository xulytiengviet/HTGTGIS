HTGTGIS adapts [giathanh/vietnam-province-map](https://github.com/giathanh/vietnam-province-map/tree/d9a386725c5df3f3ccdb6f61aab17da272070c68). We regroup the SVG geometry, use custom fills and labels, enlarge island point symbols and associate provinces with vehicle prefixes. The following notice and software license accompany this adaptation.

# Geographic data and attribution

The MIT license applies to the library code. Keep the following credits with the map data, including when using the SVG paths directly. Identify any further changes you make.

## Boundaries

[Viet Nam – Subnational Administrative Boundaries](https://data.humdata.org/dataset/cod-ab-vnm), HDX COD-AB version 01, 18 February 2026. Source credited by HDX is the Vietnam Department of Surveying, Mapping and Geographic Information, Ministry of Agriculture and Environment (Cục Đo đạc, Bản đồ và Thông tin địa lý Việt Nam). Distributed under [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).

The library reprojects the provincial layer to a VN-2000 Lambert conformal conic display, simplifies shared edges, rounds coordinates and converts polygons to SVG paths. It adds label anchors and groups island links by province. The two offshore records are stored separately from the 34 provincial paths.

The SHA-256 digest of the source file `vnm_admin1.geojson` is `380b0ed711ef3d549bc5f785e4499d9487973d6cd027ddc4d69b19497ff064f2`.

## Other references

- Additional representative island coordinates come from the VN-2000 geographic names list in [Circular 33/2024/TT-BTNMT](https://mae.gov.vn/noidung/Lists/VBQPPL/Attachments/514/1_DanhMuc_TT_DiaDanh_BanHanh.pdf#page=138). Symbols are enlarged for visibility.
- Province names and two-digit identifiers follow [Decision 19/2025/QĐ-TTg, Appendix I](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/19ttg.signed.pdf#page=4). The lowercase lookup keys and three display regions are library conventions.
- The [VNSDI national map](https://vnsdi.mae.gov.vn/downloads/hcvn_9tr_2025.pdf) provides a visual reference.

This generalized map is intended for interactive displays. It cannot establish survey or legal boundaries. No endorsement by the sources is implied. The snapshot predates the [Hà Nội and Phú Thọ adjustment effective 1 January 2027](https://xaydungchinhsach.chinhphu.vn/dieu-chinh-dia-gioi-don-vi-hanh-chinh-cap-tinh-cap-xa-119261126224954866.htm).


MIT License

Copyright (c) 2026 vietnam-province-map contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

This license covers the software. See NOTICE.md for geographic data sources
and their separate terms.

