Company logos for the signposts on the road. One file per company, named after the company
(lowercase, the part before any brackets, spaces and dots as dashes):

| Company in content/road.json | File |
|------------------------------|------|
| Glassdoor                    | glassdoor.svg |
| Pinterest                    | pinterest.svg |
| Impact.com (Trackonomics)    | impact-com.svg |
| Amadeus                      | amadeus.svg |

Use an SVG. Colours set in the file are kept (Pinterest and Glassdoor are in their brand colours); paths without a fill are drawn in ink. A company without a
file gets a small round badge with its first letter instead. Then run `npm run build`.

pinterest.svg and glassdoor.svg are from Simple Icons (simpleicons.org, CC0). The logos
themselves are trademarks of their companies, shown here to name past employers.
