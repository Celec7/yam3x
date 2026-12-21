# FAB menu: project design guide

## Scope

A FAB menu expands a regular floating action button to reveal a short group of related actions. It is not a selectable list or a general-purpose dropdown. See [FAB menu overview](https://m3.material.io/components/fab-menu/overview).

## Design target

- Keep the trigger in its page position as the menu opens. Place expanded actions in the arrangement and count shown by the [FAB menu specifications](https://m3.material.io/components/fab-menu/specs). Use 2–6 related actions; do not use a FAB menu for a single action, with a toolbar or navigation rail, or from an extended FAB or another component.
- Keep pill-stack actions rounded and hugging their content; do not use fixed widths or truncate labels, and keep the action icon unless the action intentionally has none. The Web menu follows the baseline Menus geometry and states.
- `fab-menu.geometry.close`: Align the pill-stack close control with the trigger as shown in the [anatomy and measurement figures](https://m3.material.io/components/fab-menu/specs). The pill-stack close button is always 56 dp with a 20 dp icon and an 8 dp gap to the nearest item. Medium and large close buttons keep their top anchor with 40/56 dp bottom clearance; use 16 dp screen margins, increasing to 24 dp on large/extra-large windows.
- Use the available color configurations and action treatment from [FAB menu specifications](https://m3.material.io/components/fab-menu/specs). Keep each action's label visible. Pill-stack items are 56 dp high with 24 dp leading/trailing space, a 24 dp icon, an 8 dp icon-label gap, and 4 dp between items.
- `fab-menu.state.focus`: Pill-stack items use the 3 dp `secondary` focus indicator with a 2 dp offset. The Web baseline menu uses the baseline inner focus treatment (offset -3 px) and baseline Menu states. Pill-stack items rest at elevation 0, use level 4 on hover, and level 3 on focus and press.
- Opening and closing use coordinated motion between the trigger and actions. Follow the behavior in [FAB menu guidelines](https://m3.material.io/components/fab-menu/guidelines) and respect the shared reduced-motion preference.
- `fab-menu.a11y.keyboard`: Give actions clear accessible names and support keyboard navigation, activation, and dismissal. On Web, use the [ARIA menu-button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) alongside [FAB menu accessibility](https://m3.material.io/components/fab-menu/accessibility).

## Project decisions

The following are project decisions.

- The caller owns the FAB's page placement and the results of each action. Material defines two to six actions and primary, secondary, or tertiary color sets.
- Opening leaves focus on the transformed close trigger. Arrow Down or Arrow Up enters the enabled actions; Escape returns focus to the trigger and Tab closes the menu while continuing in page order.
- The menu offers a pill-stack presentation and a Web menu presentation. The pill stack maps the Expressive FAB menu tokens; the Web menu follows the official Web note to use baseline Menus geometry and states. The surface can position relative to the trigger, and item content can align within full-width rows.
- A selected item is an optional, caller-controlled visual state for the Web menu presentation; it does not change the action's activation or menu dismissal behavior.
- The pill stack opens above the trigger by default. If fewer than two actions fit above and there is space below, it opens below instead; exactly two fitting above keeps it above. It re-evaluates placement while the page scrolls and scrolls its actions within the available height without covering the trigger.
- The Web menu presentation keeps the trigger in its FAB appearance (no close-button morph) and omits `aria-pressed` so the trigger follows the ARIA menu-button pattern (`aria-haspopup`, `aria-expanded`, `aria-controls`). It opens below the trigger by default (4 dp gap) and flips when the viewport requires it.
- Expanding an action into a page container is owned by the consuming application; the component emits the selection and restores the trigger.
- The baseline Web selected appearance is a caller-controlled project extension; the component does not claim it matches unpublished baseline selected tokens.
- Disabled actions remain visible, cannot activate, and are excluded from keyboard navigation. Material's FAB menu API does not define disabled actions.
