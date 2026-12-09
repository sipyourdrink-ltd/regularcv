# Thirty Worlds — style rework review

Date: 9 December 2026. This replaces the restrained visual direction in `c08aa2de7f58bce63db209d8692a811312a6c1de`, in the same PR. The earlier candidate's technical results remain historical evidence, not artistic acceptance.

## See the result

- [Interactive offline gallery](../../demos/thirty-worlds.html): all 30 real rendered scenes, synthetic CV, selection, navigation and native scene controls. Download the HTML and open it in a browser.
- [Motion montage](../../assets/thirty-worlds-motion.gif): six scenes, 24 sampled frames, six-second loop. Chromium's animation timelines were sampled and real action buttons clicked; this is not an exact real-time screen recording.
- [All 30 gallery thumbnails](../../assets/thirty-worlds-contact-sheet.webp).

## Independent visual inspection

The reviewer inspected Acid Line, Castle, Karaoke, Numbers Station, Red String, Battle Menu, Milk Bar and Ransom references, then all 30 new designs individually at readable size. The resulting judgment is that the rewrite substantially matches the original idea of a CV inhabiting a machine, performance, collection or landscape. No remaining example was identified as only a small themed icon above a standard CV. This judgment does not substitute for owner taste approval.

Corrected and rechecked findings: missing animated bee, glider overlap, low-contrast education dates, hard-to-find pause controls, a broken word in the Monsoon heading, and Mycelium contacts against pale mushroom gills. A generic proof count now uses the neutral label `Count`, rather than inventing a merged-PR meaning. Mycelium and Migration actions now alter geometry or flow as well as color.

Soap Bubble Laboratory and Paper Lantern Festival are the softest, more atmospheric designs. The reviewer considered this a range within the collection, not a defect. Their scene structure still carries the facts.

## Browser evidence and its limits

The parent ran Chromium against 30 designs × four fixtures: standard, minimal, long (12 jobs), and Hebrew RTL. The full run contains 631 checks covering factual retention, clipping, actual moving pixels, action changes and cycling, exact pause stability, reduced motion, mobile horizontal overflow, print text, script errors and external resource requests.

The initial full run passed 629 checks and retained two failures: Tea and Bubble differed by 21 and 2 pixels in the first reduced-motion screenshot pair. Inspection found no active animations; the first locator screenshot scrolled the tall page and changed rasterization. The harness was corrected to prime screenshot positioning before the two strict captures. No threshold was relaxed. The focused two-scene run passed 23/23 checks. A later Mycelium header contrast correction passed 22/22 checks across all four fixtures.

`current.json` selects the latest relevant result for each original named check: **631/631**, with the initial failures preserved and linked to the follow-up runs. Its 120 HTML SHA-256 values were compared with freshly rendered current source output: **120 matches, zero differences**. These browser runs were performed on a working-tree candidate; their original base commit and dirty state are retained honestly. `source-binding.json` records the final source hashes and legacy-render comparison.

The gallery itself passed 12/12 viewer checks, including selection, wrapping, embedded actions and pause, corrected Mycelium styling, and a 390-pixel viewport. The motion montage records six real rendered scenes. Neither result establishes owner acceptance.

The original 74 templates were compared with the baseline in both preview and export mode, using the same synthetic CV and seed: **148/148 byte-identical renders**.

Final local gates: **166/166 unit tests**, TypeScript checking, production UI build, the five-artifact design lock and whitespace checks passed. The existing PDF bundle-size advisory remains. All 104 thumbnails total 2,865,688 bytes against the 2,867,200-byte limit; only 1,512 bytes of headroom remain. The original 74 thumbnail files are unchanged.

Validation is bounded to Chromium. Safari, Firefox, assistive-technology behavior and owner aesthetic approval are not established by these receipts. This PR does not merge or deploy the collection.

## Retained machine-readable receipts

- [Full initial run](full.json), including both screenshot failures.
- [Mycelium correction](mycelium-correction.json).
- [Reduced-motion recheck](reduced-motion-recheck.json).
- [Current per-check results and HTML hashes](current.json).
- [Final source binding and original-template comparison](source-binding.json).
- [Interactive gallery](gallery.json) and [motion montage](motion-preview.json) checks.
