# Attribution and reuse boundaries

The [MIT license](LICENSE) applies to the project's original software, documentation, procedural artwork and earlier generated fictional examples. See vehicle artwork below. The three typefaces have separate license notices. These terms do not convey rights to any historical repository or external dataset.

## Implementation history

- Earlier research on typography, row layout, background availability, weather effects and annotation alignment informed the choice of test conditions. The examples use original procedural scenes and fictional text.
- **[NNDam/Vietnamese-License-Plate-Generator](https://github.com/NNDam/Vietnamese-License-Plate-Generator/tree/b440ae69f0c897a767bb5b877cf348445ae89fbb)** at `b440ae69f0c897a767bb5b877cf348445ae89fbb` provided historical examples of one- and two-row rendering, punctuation handling and per-character annotations. No affirmative reuse permission was established for its font, photos, code or sample outputs. None are distributed here.
- **[thtcsec/vn-lpr-gpu-synthesis, January](https://github.com/thtcsec/vn-lpr-gpu-synthesis/tree/62e2e9867a1bcb40f90cacfe7bbe15a1ad73b887)** at `62e2e9867a1bcb40f90cacfe7bbe15a1ad73b887` and **[March](https://github.com/thtcsec/vn-lpr-gpu-synthesis/tree/7380fc17393c01fdd27ef7ed91616b839d95af02)** at `7380fc17393c01fdd27ef7ed91616b839d95af02` motivated the shared pixel and label transforms. January could pair transformed images with original boxes. March tracked boxes through augmentations. This implementation projects an ordinal mask. No historical code or speed claims were carried over.
- **[thtcsec/vn-lpr-auto-trainer, January](https://github.com/thtcsec/vn-lpr-auto-trainer/tree/aceb7f9fd0d033d971cc2457d63498226b5c9254)** at `aceb7f9fd0d033d971cc2457d63498226b5c9254` and **[March](https://github.com/thtcsec/vn-lpr-auto-trainer/tree/99d02a32fd84af2caf3b84213b4c96e17598fca1)** at `99d02a32fd84af2caf3b84213b4c96e17598fca1` exposed risks in file-level splitting and metric interpretation. This project groups related samples, validates complete file sets and scores held-out predictions separately. No trainer or publishing automation was imported.

The two historical thtcsec repositories have inconsistent MIT references and additional restrictions. This release uses independently written components and excludes the disputed material.

## New work

For v0.2 we independently implemented the controlled gallery profiles, padded mask projection, inspection sheets, HTML filters, CSV checks and grouped edit-distance summaries. The gallery adapts the idea of [domain randomization](https://arxiv.org/abs/1703.06907) to seeded imaging conditions. Difficulty labels describe recipes. The [VNLP description](https://github.com/fict-labs/VNLP/tree/2d8d04d213f8cdb874efc66b5bcba802ad94d6dc) informed the coverage questions. The interchange format and invented fixtures are our own. No provider images or annotations are included.

The accepted research prototype supplies the camera-style renderer, synthetic marks and mask-derived labels. The alpha extends that implementation with seeded variations, connected-component splits, statistics, replay, an aggregate OCR scorer and CPU measurements. All synthetic text is generated from an artificial prefix vocabulary. Gallery v3 adds procedural grille slats, painted bumpers, mudguards and taillights. Character grouping follows the [documented subset](REFERENCES.md#gallery-v3-scope). Gallery v3 uses procedural backgrounds. Native runs and the fixed primary study use the generated artwork described below. Public examples contain no source photography.

## Included font

Barlow Condensed SemiBold, copyright 2017 The Barlow Project Authors. The unmodified [font](vn_lpr/assets/BarlowCondensed-SemiBold.ttf) and [license](vn_lpr/assets/OFL.txt) come from [google/fonts at cffbc424fcb5505f068e47bd9e0ee9c20e0d183b](https://github.com/google/fonts/tree/cffbc424fcb5505f068e47bd9e0ee9c20e0d183b/ofl/barlowcondensed). The font remains under SIL OFL 1.1. Retain its copyright and license when redistributing. Do not sell the font on its own. The [OFL FAQ](https://openfontlicense.org/ofl-faq/) explains treatment of artwork.

| File | SHA-256 |
|---|---|
| BarlowCondensed-SemiBold.ttf | `7b619d14bc2327509a9ef32b0890f709626f7ecc9ff61191c2a4314c5499d2d9` |
| OFL.txt | `186d750eb496a4c17a76385f82be6aea2ac1cf2de074a811d63786cf374ea73f` |

## Alternate typefaces

We obtained the following unmodified variable fonts and notices from google/fonts at the same revision as Barlow. The filenames omit the weight-axis suffix. Both are rendered at weight 600. Preserve the corresponding notices under SIL OFL 1.1. No font binaries were modified. The comparison script uses the packaged resources only.

| Source | Author and license | SHA-256 of font |
|---|---|---|
| [Oswald](https://github.com/google/fonts/tree/cffbc424fcb5505f068e47bd9e0ee9c20e0d183b/ofl/oswald) | [2016 The Oswald Project Authors](vn_lpr/assets/Oswald-OFL.txt) | `5b38c246e255a12f5712d640d56bcced0472466fc68983d2d0410ec0457c2817` |
| [Roboto Condensed](https://github.com/google/fonts/tree/cffbc424fcb5505f068e47bd9e0ee9c20e0d183b/ofl/robotocondensed) | [2011 The Roboto Project Authors](vn_lpr/assets/RobotoCondensed-OFL.txt) | `dace262afcee68a5276f200d8026c57221735c0118ab5fda8c2c0d3dc409a8d0` |

The systematic resampling implementation and procedural ambient lighting are original code. The weighting choices are synthetic design parameters.

## External dependencies and data

[Python](https://docs.python.org/3.11/license.html), [NumPy](https://github.com/numpy/numpy/blob/v2.2.6/LICENSE.txt), [Pillow](https://github.com/python-pillow/Pillow/blob/11.3.0/LICENSE), [OpenCV](https://github.com/opencv/opencv/blob/4.10.0/LICENSE) and its [Python packaging](https://github.com/opencv/opencv-python/blob/4.x/LICENSE.txt) retain their own terms. No interpreter, native wheel, model weights or third-party dataset is bundled. See [references](REFERENCES.md) for research access requirements. Dataset users must independently obtain authorization.

## Aggregate calibration

The optional diagnostic and render response are original NumPy and OpenCV code. Rounded scene summaries informed exposure and chroma choices. No camera crops, spectra, recognized strings, interface annotations or third-party training datasets are packaged. See [methods and references](docs/CALIBRATION.md).

## Vehicle artwork

`vn_lpr/assets/vehicles.png` is a text-prompted OpenAI ImageGen output for the fixed study. Eight blank mounts in one 1024 by 1536 raster. SHA-256 `79fe152bcff8dcc025195012c27a781726df15a71e7ab93102ce1960245292a3`. No reference image input. The toolkit adds all text, pose registration, lighting and annotations locally. No imported vehicle photographs. The [OpenAI terms on content](https://openai.com/policies/terms-of-use/#content) describe rights between the user and OpenAI to the extent permitted by law. They do not establish exclusivity or third-party clearance. The project offers its rights in this new artwork and composite examples under MIT, to the extent held. The image is AI-generated and may be non-exclusive. See also the [business terms on output](https://openai.com/policies/services-agreement/). No logos, labels or readable identifiers were observed on the blank artwork. Keep the MIT notice and font notices with redistributions.

### Native scene extension

Two more original AI-generated sheets were produced with text-only OpenAI ImageGen prompts under the same terms as vehicles.png. No reference imagery, stock photography, historical assets or private data entered these prompts. These are simulated street scenes. Incidental distant figures or shapes are synthetic. New project artwork is under MIT to the extent the project holds rights. The terms assign the provider's output rights to the user subject to applicable law. They do not warrant third-party clearance. No brand endorsement or exclusive copyright is claimed.

| Asset | SHA-256 | Content |
| --- | --- | --- |
| vehicles1.png | c0cc71c781eaf1d79688efe3b498545a0bf0b6827f24c216f7d9fe49dc83e44b | Four motorcycle rears, two car fronts, hatch and van |
| vehicles2.png | 64365fcf31bc23b6b7bcc955d85e6c1d160892c4adef2664136bb8abec1344ca | Four motorcycle rears, two car fronts, SUV and truck |

Each 1024 by 1536 sheet stores eight independently composed tiles. No recolor, crop or illumination variant increases the scene count. Registration coordinates were annotated by hand. BlenderProc and domain randomization are conceptual references only. See the [case study](docs/CASE_STUDY.md).

