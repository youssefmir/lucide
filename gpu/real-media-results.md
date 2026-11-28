# Fall detection on real photos and video frames

On 28 November 2026, we ran Grounding DINO Tiny and SAM 2.1 Tiny on nine photographs and twelve frames from three clips. We ran the production browser worker on the same six bathroom photos. The photos were resized to a maximum side of 768 pixels for both runs. The external media stays on Wikimedia Commons and can be tested locally with `python -m gpu.evaluate`.

## Bathroom photos

| Scene | Browser worker | Grounding DINO and SAM 2 | Source |
| --- | --- | --- | --- |
| Checkerboard tiles | Labeled the tiles as a rug. | Labeled the tiles as a rug. | [Bathroom with bathtube, Gürkan Sengün](https://commons.wikimedia.org/wiki/File:Bathroom_with_bathtube.jpg) |
| Cruise cabin shower | Labeled the shower hose as a cable. | Labeled the hose as a cable and added a towel detection. | [Bathroom of a cruise cabine 02](https://commons.wikimedia.org/wiki/File:Bathroom_of_a_cruise_cabine_02.jpg) |
| Model bathroom | Labeled the toilet as a stool and added a cable detection. | Labeled the hanging curtain as a towel. | [Baño modelo, Richard Chris 29](https://commons.wikimedia.org/wiki/File:Ba%C3%B1o_modelo.jpg) |
| Two red mats | Detected one of the two mats and added a large object detection. | Detected the same mat and added towel and box detections. | [Bathroomcarpet, Jakez](https://commons.wikimedia.org/wiki/File:Bathroomcarpet.jpg) |
| Small bathroom | Flagged the hanging towel, the toilet and other fixtures. | Flagged the hanging towel and added a cable detection. | [Small Bathroom, pasa47](https://commons.wikimedia.org/wiki/File:Small_Bathroom.jpg) |
| Bath with a floor mat | Labeled the floor area as an object and the shower hose as a cable. | Found the mat and assigned a mixed box-and-towel label to an adjacent region. | [Bathroom in Tallinn 2, Dmitry G](https://commons.wikimedia.org/wiki/File:Bathroom_in_Tallinn_2.jpg) |

The GPU candidate also missed the thin extension cord crossing an apartment floor, the mat in a close-up, and the shoes in an entryway. [Extension cord](https://commons.wikimedia.org/wiki/File:Empty_apartment_room_with_extension_cord.jpg) · [Door mat](https://commons.wikimedia.org/wiki/File:Door_mat.jpg) · [Entryway](https://commons.wikimedia.org/wiki/File:Genkan-M9774.jpg)

## Video frames

- Hotel bathroom with mirrors, at 4, 12, 21 and 32 seconds. The candidate returned towel or box detections on two frames. The camera mostly showed mirrors and walls. [Hotel bathroom clip, Pittigrilli](https://commons.wikimedia.org/wiki/File:Man_in_hotel_bathroom_with_mirrors_all_around,_turning_and_making_video_thereof.webm)
- Cellar walkthrough, at 20, 59, 100 and 180 seconds. The candidate returned detections on two frames and an empty result on two. [Cellar walkthrough, Pittigrilli](https://commons.wikimedia.org/wiki/File:Walk_through_a_seemingly_endless_cellar_below_an_appartment_block_in_Munich,_Germany.webm)
- Outdoor shower, at 1, 5, 9 and 13 seconds. All four frames produced irrelevant box or towel detections. [Shower clip, Curpharar](https://commons.wikimedia.org/wiki/File:Some_water_coming_out_of_a_shower.webm)

## Qovery speed check

On Lucide's separate demo bathroom fixture, the Tesla T4 ran detection and segmentation in a median of 598 ms. The same models took 12,204 ms on two vCPUs on the same service. The median uses three runs after warm-up. The timings cover model processing and exclude the browser-to-server round trip. [Benchmark report](https://p8080-z4dfc4a91-z9f3e5884-gtw.z3bfa4a28.rustrocks.me/healthz)

Both detectors benefit from a floor-framing check and from confirming that a detected object is in the walking path before suggesting an action. The GPU candidate remains in the benchmark while those checks are evaluated.
