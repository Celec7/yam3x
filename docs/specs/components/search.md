# Search: project design guide

## Scope

Search lets people enter a query and review suggestions or results. It is distinct from the Search app-bar variant, which is an entry point to a separate search view. See [Search overview](https://m3.material.io/components/search/overview).

## Design target

### Appearance and layout

- Use the contained style for new designs. Its bar stays filled and rounded when focused, and its outer margins change from 24dp to 12dp. The divided style is the baseline configuration and separates the bar and result list with a divider. See [Search guidelines](https://m3.material.io/components/search/guidelines) and [Search specifications: variants](https://m3.material.io/components/search/specs).
- `search.geometry.contained`: Use the 56dp bar height, 360–720dp nominal width, 24dp unfocused and 12dp focused pane margins, 24dp icons, and 4dp icon-to-text gaps from the [Search specifications](https://m3.material.io/components/search/specs). Leading and trailing actions use 48dp targets inset 4dp from the bar edge; adjacent trailing actions have no additional gap. The contained bar changes width and margin with the fast spatial spring.
- `search.geometry.divided`: The baseline divided style uses a 56dp docked header and a 72dp full-screen header that spans the viewport edge to edge with a 0px radius; the divider sits directly under the header. Docked divided results keep the 28dp container shape.
- `search.state.focus`: Use a 3dp focus indicator with a 2dp outline offset. Map the indicator to the System secondary role. The official Search-Bar token rows were not captured in the evidence snapshot, so the numeric thickness/offset are a documented project decision pending token publication.
- Map Search bar and input colors to the roles in the [Search color diagrams](https://m3.material.io/components/search/specs): the bar uses surface-container-high; full-screen results use surface-container-low; docked results use surface-container-high; supporting text and trailing icons use on-surface-variant; input and leading icon use on-surface.
- `search.adaptive.layout`: Use full-screen Search at compact widths and docked Search at medium or expanded widths. Docked results appear below the bar and use a scrim over page content. See [Search guidelines: responsive layouts](https://m3.material.io/components/search/guidelines).
- Keep the query visible while results are shown. The Back affordance, Escape, and docked scrim release focus and return the bar to its original state; opening focuses the input and clear keeps focus in the input. See [Search guidelines](https://m3.material.io/components/search/guidelines).

### Interaction and accessibility

- `search.behavior.query`: Provide suggestions or results in a list below the focused bar. The hint names the searchable content and also labels the input. Give icon buttons action-specific names and announce result updates. See [Search accessibility](https://m3.material.io/components/search/accessibility).
- `search.a11y.focus`: Support keyboard movement through controls and results, and keep focus within modal Search until it closes. See [Search accessibility](https://m3.material.io/components/search/accessibility).

## Project decisions

The choices below are project-defined.

- Both styles remain available. Contained is the default and follows the Expressive recommendation; divided is retained as the baseline option for existing project designs.
- Input and supporting text use the shared System body-large typography tokens so theme-wide type settings stay consistent.
- Automatic layout uses the measured content-pane width to select docked Search at 600px or wider and full-screen Search below 600px.
- The feature using Search owns the searched data, result ranking, and what selecting a result does. Search owns query entry and the focused results surface.
- Search fits its available pane instead of overflowing to enforce the 360dp nominal minimum. In panes narrower than 408px while unfocused or 384px while focused, the bar may be narrower than 360px. Provide enough space to meet the official width range when the layout allows it.
- `disabled` is a project extension: it prevents opening, closes an open surface, disables the input and trailing actions, and applies the shared 38% disabled opacity. Material does not define a disabled Search state.
- The `trailing` slot is flexible composition content; follow the official limit of at most two trailing icons/icon buttons, or an avatar (30dp) plus up to one other trailing icon. Clear is optional and separate from that limit.
- Closing releases focus rather than refocusing the collapsed bar. The consumer owns returning focus to its own trigger when it unmounts or hides Search.
