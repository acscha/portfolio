Drop your doodles and watercolors here. The build picks them up by name (.webp, .png, .jpg, .svg or .gif):

| File name   | Where it shows                                  | Suggested size |
|-------------|-------------------------------------------------|----------------|
| tangle.png or tangle.jpg | Your scribble scan for the hero. Run `npm run trace` to turn it into tangle.svg (see the main README) | any; a clear scan |
| skyline-<stop id>.* | Replaces my line sketch for that stop, e.g. skyline-vienna.svg. Ids are in content/road.json | 480 x 200, ground line near the bottom |
| divider.*   | Small doodle beside the dotted trail between sections | 200 x 200 |
| corner.*    | Top-right corner of each project card           | 200 x 200      |
| olive.*     | Mark beside the road (replaces the line drawing) | 120 x 120     |
| lavender.*  | Mark beside the road (replaces the line drawing) | 120 x 120     |

Transparent PNG or WebP works best. Then run `npm run build`.
