# Avatar models

The avatar pack (`male.*`, `female.*`) is built by `scripts/build-avatar.mjs` from the human models of
Pulsar ([4woken/Health-Monitoring-Software](https://github.com/4woken/Health-Monitoring-Software),
`public/human/`). It keeps the body without its skin texture and eight organs.

| What | Source and licence |
|---|---|
| Both bodies (geometry, normals) | MakeHuman Community hm08 base mesh and adult targets, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), fitted by Pulsar. The anatomical pelvic surface Pulsar adds to the male body is left out. |
| Male organs: brain, eyeballs, heart, lungs, pancreas, leg bones | BodyParts3D, © The Database Center for Life Science, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ([source](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html)); male lungs from the HuBMAP Human Reference Atlas, CC BY 4.0 |
| Female organs | HuBMAP Consortium, Human Reference Atlas 3D reference organs (Visible Human female), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ([source](https://humanatlas.io/3d-reference-library)) |

Changes: organs registered to each body by Pulsar; positions quantised to 16 bits and normals to 8 bits
for the web. Each organ is one reference person, simplified: not a model of the member.
