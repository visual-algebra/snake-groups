# Snakes and ouroboroi

[Launch the app](https://visual-algebra.github.io/snake-groups/) · [Download the offline HTML](https://github.com/visual-algebra/snake-groups/raw/refs/heads/main/dist/Snakes%20and%20ouroboroi.html)

An interactive companion to [Torsors and Tilings from Toric Toggling](https://arxiv.org/pdf/2305.07627) by Colin Defant, Michael Joseph, Matthew Macauley and Alex McDonough.

Open **index.html** in a modern browser. The app works offline and requires no installation. To take it to another computer, copy **dist/Snakes and ouroboroi.html**. The paper links require a connection.

## Try the running example

Hover over a dotted label or use Tab to see a definition. Click or tap to keep it open. Several definitions show the calculation for the current orbit. In **All orbits**, use the question marks beside the headings. Press Escape or tap elsewhere to dismiss a definition.

1. Start with the seven rows of Figure 2. Select a row to see the occupied vertices. Click **Start here** to rotate the rows.
2. Highlight **Snakes**, **Co-snakes** or **Both**. Click a 1 to trace its paths. The cyclic words now start at that entry. Increase **Periods** to see how the colors continue across repeated rows.
3. Select **k-fold table** and try frequencies 1, 2, 3 and 6. The 2-fold table gives Figure 13. The 6-fold table is the first to preserve every path color.
4. Use the expand icon for a larger view. The arrow keys move between rows when the table is focused. Home and End select the first and last rows. Escape exits the expanded view.
5. Export an SVG for slides, a CSV of the displayed rows, or JSON with the orbit and group data. SVG includes the active path highlighting and omits the selected-row marker.

## Share a view

Use **Copy link** beside **Export** to make a snapshot. The link restores the exact first row, distance, scroll or finite view, periods and frequency, selected row, zoom, highlighting, ribbons, trace, fibers, and the starting position of a visible scale. Changes you make later leave the copied link unchanged.

Try [Figure 2 with a scale and fibers](https://visual-algebra.github.io/snake-groups/#x=00001010000&d=1&highlight=both&fibers=1&scale=5) or [the distance-2 example as a two-fold table](https://visual-algebra.github.io/snake-groups/#x=0000000010000&d=2&view=table&k=2&highlight=both&fibers=1&scale=9).

The settings are stored after the `#` in the URL. The starting binary string determines the vertex count, so the link is independent of the orbit menu order. Links from the offline edition also open the public site. If automatic copying is unavailable, the app selects the link for manual copying.

## Compare orbits

Choose **All orbits** to compare scrolls at the selected size and distance. Select a heading to sort the entire list and select it again to reverse the order. The orbit number always refers to the representative's position in the original menu. The period counts rows in one scroll period. Both words start at the representative's first live entry and sort by their expanded steps. Equal values are ordered by orbit number.

The **Snakes α** and **Co-snakes β** columns count the paths in the scroll. A slither has β steps and a co-slither has α steps. For example, the opening orbit has two snakes and six co-snakes.

Select any row to open its scroll beginning with the representative. Reopen **All orbits** to return to that row in the sorted list. **Current orbit** finds it again after sorting or changing pages. Close the summary with Escape to leave the scroll unchanged.

**Export CSV** saves all pages in the chosen order with the full step words. For distances of 3 or more, a space separates consecutive co-steps. When importing into a spreadsheet, set the representative column to text to preserve leading zeros and long binary strings.

## Cycle powers

Choose **Vertices** and **Distance** in the same app. Distance 1 gives the original cycle. Distance d joins vertices separated by 1 through d edges along the shorter arc of the original cycle. The maximum distance is ⌊n/2⌋. Each vertex is toggled in order using all of its neighbors in this graph. The blue edges in the diagram show the additional adjacencies. Some short edges curve inward to clear intervening vertices.

Use **Quick guide → Try the 45-row distance-2 example** to open the example on 13 vertices. Its first live entry gives DDED and LM, which are cyclic shifts of EDDD and ML.

The generalization below uses the following step conventions. The app checks the two candidate directions for a snake and searches the indicated range for a live co-successor.

| Distance | Snake | Co-snake, always 2 rows down |
| --- | --- | --- |
| 1 | E moves 2 right, D moves 1 down and 1 right | S moves 1 left, L moves 2 left |
| 2 | E moves 3 right, D moves 1 down and 1 right | S, M, L move 2, 3, 4 left respectively |
| d ≥ 3 | E moves d + 1 right, D moves 1 down and 1 right | Move between d and 2d left |

E always means east by d + 1 positions. Slithers use the letters E and D at every distance. For d ≥ 3 the co-slither uses numbers for left shifts. Centered dots separate adjacent numeric co-steps, and JSON uses arrays for those co-slithers to keep multi-digit distances intact.

Superscripts abbreviate runs within the shortest repeating block. An outer exponent counts copies of that block. For instance, ED²ED³ has degree 1 and (ED²)³ has degree 3. Hover over a word for the expanded sequence. The distance-2 reference records the shortest repeating slither block and uses 3 for E.

Each menu representative is the largest row of its toggle orbit. Starting with a 1 is not always possible. For example, two of the five orbits for n = 8 and d = 2 have first-column sum zero.

## Conventions

### Scale and fibers

**Show scale** starts at the first live entry. Select any digit, use the buttons next to the range, or press ← and → with the table focused. The solid ring is included and the dashed ring is excluded. On Figure 2, positions 5 through 46 include 12 live entries. Six successor steps or two co-successor steps from position 5 lead to position 47.

**Show fibers** colors each 1 by its pair of path indices. Hover over any digit to see its position and, for a live entry, its two indices. With the scale off, click a 1 to isolate that fiber. With the scale on, click a 1 to measure from there. The word displays follow a live starting point.

The scroll extends by whole periods as needed. A finite table keeps its frequency and projects the scroll interval onto the closed table. Its colors distinguish intersections of ouroboroi and co-ouroboroi. If the interval makes one or more full laps, the outline shows the remainder.

### Indexing and calculations

- The cycle has 3 to 29 vertices. The program generates the orbits for the selected size. The menu lists their lexicographically largest members in descending order. Paste any member of an orbit in the search box to use it as the initial row. Vertices are fixed, so cyclic rotations of a binary string need not belong to the same orbit.
- Rows start at 0 and columns at 1. The opening representative is 10100001010. The first row is 00001010000 to reproduce the paper.
- A scroll displays 1 to 1,000 periods. Its sum vector is computed over one period. A finite table has 1 to 1,000 folds, with sums over the whole table. SVG export supports up to 3,000 rows. CSV and JSON support all selections.
- The number of snakes is α and the number of co-snakes is β. These are the indices of ⟨s⟩ and ⟨c⟩ in the snake group. A slither has length β and a co-slither has length α.
- The ticker tape advances d + 1 for a horizontal move, n + 1 for D, and 2n − j for a co-step moving j positions left. The scales p and q come from the shortest repeating blocks of the step words. The common scale is p times the degree and q times the co-degree, as in Lemma 2.17 for d = 1.
- The first live entry anchors the snake and co-snake numbered 1. The co-successor advances the snake index and the successor advances the co-snake index. Scroll coloring uses these indices modulo α and β. Finite coloring reduces them modulo the numbers of ouroboroi and co-ouroboroi.
- The program computes the finite group from the actual translations of the ticker tape. In generator coordinates the scroll relation is (β, −α). Closing a table adds a relation (x, y) representing translation by the full length of its orbit vector. The determinant βy + αx equals the number of live entries. The gcd of all four coordinates is the first Smith invariant. This method preserves the actual generator action even where substituting finite path counts in the scroll relation would give different endpoints.
- The screen numbers tape positions from 1. JSON uses zero-based tape positions. When a scale is highlighted, scaleWindow gives the half-open interval [start, stop), the endpoint after wrapping, and the number of full turns and remaining entries. The scroll object contains the rows of one period and the table object gives the finite quotient, if selected. Word objects contain the full word, primitive unit and exponent. The displayed words may be cyclically shifted by tracing a live entry.

## Development

The browser loads math.js, scroll.js, definitions.js, orbit-summary.js, share.js and app.js directly. The dynamics and the step rules are isolated in math.js. The graph and the toggles share the edge list generated for each cycle power. Computations at higher distances are tested over this app's finite range.

Run the math tests with Node.js and regenerate the portable edition after editing the source.

```sh
node --test test/*.test.cjs
node portable.cjs
```

Set ORBITS_FILE to the path of the original distance-1 data and DISTANCE2_FILE to the path of the distance-2 data to run the reference comparisons. Both files are optional and stay outside the app.
