# What to borrow from Tandoor and Mealie

Research for [#139](https://github.com/Falo04/Taverna/issues/139) (map: [#138](https://github.com/Falo04/Taverna/issues/138)). Gathered 2026-12-27.
How recipe sites publish `schema.org/Recipe` is covered by [#65](https://github.com/Falo04/Taverna/issues/65) and not repeated here.

## Summary

Both apps solve the same problems, but for many households, languages and import sources. Taverna needs a small part of either. **Tandoor is the better model for import, shopping data and cooked history. Mealie is the better model for ratings, images and ingredient-based suggestions.** Neither has a cook mode worth copying as a whole.

| Area | Borrow | Leave out |
|---|---|---|
| **Import** | Tandoor's contract: return an unsaved draft plus recipes already imported from that URL. Keep the original line next to each parsed one. Block private addresses and pin the checked IP (Mealie) | Saving before review, browser impersonation, AI, a seven-step wizard, one error for everything |
| **Parser** | Keep the whole line when unsure; flag every line where something was dropped or guessed | "The second word is the unit", which misreads "1 white wine" |
| **Units and scaling** | Exact amounts stored, rounding only for display, a fraction-or-decimal choice per unit, "less than" instead of an empty amount | User-defined units, conversion tables, unit libraries, tin diameters |
| **Shopping list** | One stored row per source (Tandoor), added up when shown | Merging rows in the database (Mealie), which causes a steady stream of wrong totals |
| **Meal plan to list** | A link from each row to its plan entry; "add these days to the list" with a review | Copying without a link (Mealie); silently changing ticked items (Tandoor) |
| **Cook mode** | Ingredients beside steps, screen kept awake, cook mode in the URL | Timers that count down in a loop, which stop with the screen |
| **Images** | Re-encode every upload to a few fixed WebP sizes, new address per upload | Keeping the original format, many images, per-step photos |
| **History, ratings, suggestions** | A log of cooked entries as the only source (Tandoor); rating and favourite per person (Mealie); "ready" and "missing 1-2" groups (Mealie) | A separate "last made" field, marking planned meals as cooked automatically |

**Four points that affect decisions already made or pending**

1. *Timers from step text* is settled on the map. Neither app does this: both store a duration per step, entered by hand. Tandoor's maintainer preferred that because text parsing could be unreliable ([T#2318]). It is still feasible, but there is no example to lean on, so prototype it with real German and English steps.
2. *Meal plan changes* need a rule for ticked items. Neither app has a good one. Suggested: a ticked row never changes; the difference appears as a new, unticked row.
3. *Free-text servings* cannot be scaled. Both apps ended up with a number plus an optional label.
4. *Ranges* ("2-3") are lost or pushed into a note by both apps, and users ask for them. Decide on them in [#66](https://github.com/Falo04/Taverna/issues/66), before the parser.

## Method and limits

- Read the source of shallow clones, without running or installing anything: Tandoor at commit [`2b5fd97`][T] (2026-12-24) and Mealie at [`59af0ca`][M] (2026-12-27). Links below point to those commits.
- Read issues and discussions found by title search, sorted by reactions. This is a sample, not a count of all feedback. Issue trackers collect complaints, so **there is little direct praise to report**; wishes with many votes are the closest signal.
- Behaviour is described from reading code. Nothing was observed in a running app.
- Points marked **Suggestion** are conclusions for Taverna, not something either app does.

**Licences.** Mealie is AGPL-3.0 ([LICENSE][m-lic]). Tandoor is AGPL-3.0 plus the "Commons Clause", which forbids selling the software ([LICENSE.md][t-lic]). Ideas and behaviour can be reused; code, translations and assets are not copied. This file contains none.

---

## 1. Recipe import from a URL

### Contract ([#68](https://github.com/Falo04/Taverna/issues/68))

**Tandoor** has one endpoint that saves nothing for normal web pages. It returns the parsed recipe, image candidates found on the page, an error flag with a message, and `duplicates`: existing recipes with the same source URL ([view][t-import], [response][t-import-resp]). The duplicate check came from a user request ([T#2857]). It compares the address exactly, so a tracking parameter defeats it.

**Mealie** saves the recipe at once and returns its address ([route][m-import]). Ingredient parsing is a second step on the saved recipe. A complaint that parsing needs a saved recipe was closed as not planned ([M#5110]). If the name is taken, it silently becomes "Name (1)" ([code][m-dup]).

**Errors.** Tandoor sends status 400 with a translated sentence, and its frontend searches that sentence for "403" to offer another way in ([page][t-import-403]). Mealie's fetcher returns "nothing" for blocked, missing and failed pages alike ([code][m-fetch]), and the import reports one code for all of them ([code][m-scraper]). Blocked sites are common in both trackers ([T#4871], [M#7700]).

**Safety.** Both check the target address.
- Mealie resolves the host once, checks *every* address, rejects private, loopback, link-local, multicast, reserved and carrier-grade NAT ranges as well as IPv4 addresses hidden in IPv6, then pins the connection to the checked addresses. The transport runs for every redirect too ([code][m-ssrf]).
- Tandoor uses a hardened HTTP library, with 2 s to connect and 10 s to read ([code][t-safe]), and allows 60 imports per user and hour by default ([setting][t-throttle]).
- Mealie stops after 15 s per attempt and 45 s in total. It supports a byte limit, but the page import does not set one ([fetch][m-fetch], [caller][m-recipe-scraper]). It also turns off TLS certificate checks ([code][m-tls]).

### Ingredient lines ([#69](https://github.com/Falo04/Taverna/issues/69))

Both rule-based parsers follow nearly the same method ([Tandoor][t-parser], [Mealie][m-brute]): read a leading number, take the next word as the unit, the rest as the food, and text after a comma or in brackets as a note.

| Input form | What they do |
|---|---|
| `1/2`, `½`, `1 1/2`, `1½`, comma or dot decimals, `100g` | Understood |
| `2-3 EL` | Lower number becomes the amount, the range goes into the note |
| No number | Amount 0, the line becomes the food |
| `4 tbsp/58 grams`, `1½ cups (210 grams)` | Tandoor keeps the first and notes the second, after a bug report ([T#4768]) |
| Amount at the end (`Milk, 1 ounce`) | Tandoor moves it to the front; Mealie's simple parser crashed ([M#9442], open) |

Known weak points:
- **Any unknown second word becomes a unit.** "1 white wine" became unit "white", food "wine" ([M#8687]). Units of several words fail as well ([T#4495]).
- **Silent loss.** Mealie's statistical parser drops the "3" in "2 to 3 tbsp" and still reports 100 % confidence, so the line is never shown for review ([M#9515], open).

Our own rule from #65, a fixed list of known units with everything else kept in the name, avoids the first problem.

### Review form ([#70](https://github.com/Falo04/Taverna/issues/70))

- **Tandoor** leads through URL, duplicates, image, keywords, steps and save. The original line is only visible after opening an ingredient's editor ([page][t-import-page]).
- **Mealie** goes through doubtful ingredients one at a time (below 85 % confidence, or with an unknown unit or food), then shows an overview with the original text under each row ([logic][m-review], [overview][m-review-all]).
- Both store the original line with the ingredient ([Tandoor][t-ingredient], [Mealie][m-ingredient]).

### Servings, long texts ([#67](https://github.com/Falo04/Taverna/issues/67))

- Tandoor stores a whole number plus a short label. It takes the first number from the page's yield, and falls back to 1 when there is none ([model][t-recipe], [code][t-servings]). A fallback of 1 looks like a real value.
- Mealie stores servings, a yield amount and a yield text, where 0 means "not set" ([model][m-recipe]).
- Tandoor cuts descriptions at 512 characters, and copies those over 256 into the first step ([code][t-desc]).

**Borrow**
- Request: a URL. Response: an unsaved draft in the shape of the create form, the raw line for each ingredient, and existing recipes with the same source URL.
- An `uncertain` mark per ingredient line, set when anything was guessed, dropped, or left over. **Suggestion:** a yes/no mark with a reason is enough; percentages suggest a precision that rules do not have.
- One page: the create form with marked rows, each showing its original line underneath. This also fits "no dialogs".
- **Suggestion:** fixed error codes the frontend translates: `invalid_url`, `address_not_allowed`, `unreachable`, `refused_by_site`, `timeout`, `too_large`, `no_recipe_found`. For `refused_by_site`, say that the site blocks imports and offer the empty form with the URL filled in.
- Mealie's address checks, repeated for each redirect, plus a time limit *and* a byte limit. Signed-in users only.
- Servings as an optional number. Leave it empty when the page has none. An optional label ("pieces") is cheap but not required.
- Remove tracking parameters before comparing source URLs. If the name is taken, use the form's normal validation; do not rename.

**Leave out**
- Saving before review, bulk import, bookmarklets, pasted HTML, YouTube, AI.
- Browser impersonation, proxies and headless browsers. Never disable certificate checks.
- Per-user rewrite rules, matching to existing ingredients (already outside v1).

---

## 2. Units, amounts and scaling

**Model.** Units and foods are user-managed records in both apps, with aliases or plural names. Tandoor stores amounts as decimals with 16 places and has a "no amount" switch ([model][t-ingredient]). Mealie uses floating-point numbers that may be empty ([model][m-ingredient]), and later has to treat totals below 0.000000001 as zero ([code][m-remove]).

**Converting.** Tandoor has fixed weight and volume tables plus user-defined conversions per food ([code][t-convert]). The table covers US and imperial variants of cups and spoons. Mealie gives each unit an optional standard value and uses a unit library ([code][m-convert]).

**Scaling.** Both multiply on display by *chosen servings ÷ recipe servings* and leave the recipe unchanged ([Tandoor][t-scale], [Mealie][m-scale]). Without servings, Mealie falls back to a plain factor, which came out of a long design discussion ([M#1390]).

**Rounding.**
- Tandoor rounds to 2 decimals by default, or shows fractions with denominators up to 16, as a user setting ([code][t-round], [settings][t-prefs]).
- Mealie decides **per unit** whether to show fractions, up to tenths, or 3 significant digits. Very small amounts show as "< 1/10" ([code][m-round], [unit field][m-unit]).
- Both had bugs where a small scaled amount vanished and only the unit remained ([T#1702], [M#7074]), and Tandoor showed 0.9 as 1 ([T#775]).
- Users want kitchen-friendly results rather than exact odd fractions ([M-D#6673]).

**Ranges.** Neither stores them. The Mealie request to scale both ends has 13 votes ([M-D#2989]); one user works around it with the lower value plus a note.

**Borrow**
- An optional amount and an optional unit. "Salt" has neither, stays unchanged when scaled, and never shows 0.
- Calculate from the stored amount every time; round only for display.
- **Suggestion** for display: g and ml as whole numbers from 10 upwards; kg and l with up to 2 decimals; spoons, cups and pieces as ¼, ⅓, ½, ⅔, ¾ when close. If rounding would give 0, show "less than ¼".
- Convert only g/kg and ml/l. Teaspoon to tablespoon (3:1) is safe in Germany but gains little. Cups to ml depends on the country, so do not convert.
- **Suggestion** for ranges: an optional upper amount. Both ends scale, and the shopping list uses the upper one so there is enough. If that is too much for v1, keep the lower amount, put the range in the name and mark the line.

**Leave out**
- User-managed units, aliases, conversions per food, unit libraries, preferred units.
- Scaling by tin diameter, step text that recalculates (Tandoor templates), recipes used as ingredients. The last one alone causes several open Mealie bugs ([M#9536], [M#9522]).

---

## 3. Shopping list

**Tandoor keeps every source separate.** Each recipe ingredient becomes one row that points to an "added recipe" record (recipe, servings, optional plan entry) and to the original ingredient ([model][t-shop-model]). The screen groups rows by food and adds amounts with the same unit. Different units stand side by side on one line, not converted ([code][t-line]). Changing the servings recalculates from the original ingredient ([code][t-edit-servings]).

**Mealie merges on save.** Items with the same food are combined, with unit conversion where possible, and each keeps references recording how much each recipe added ([code][m-merge]). Removing a recipe subtracts its share again ([code][m-remove]). This is where the bugs are:
- Wrong total when a recipe has the same food in two units ([M#9567], open). The code confirms it: the merge inside one recipe adds the numbers without converting ([code][m-samerecipe]).
- Too little added when a scaled recipe lists a food twice ([M#8758], fixed).
- Linked recipes left behind after removal ([M#9536], open).

**Ticked items.** In neither app does a new amount join a ticked item: Mealie never merges into one, and Tandoor adds ticked and open amounts separately.

**Manual items.** Mealie allows plain text without a food. In Tandoor every row needs a food, so users ask for non-food items ([T#1137]) and notes such as a brand ([T#4624]); both are open.

**Sorting.** Tandoor gives each food a category, and each supermarket its own category order ([docs][t-shop-doc]). Mealie gives each food a label with an order per list, plus manual positions ([code][m-sort]).

**Live updates.** Both poll.
- Mealie reloads the whole list every 5 s and pauses after 5 idle minutes ([code][m-poll]). An answer that was already on its way could overwrite a fresh tick, so items came back while two people were shopping ([M#6269], fixed).
- Tandoor asks for rows changed since the last check, every 5 s by default ([code][t-sync]). A deleted row cannot appear in that answer, so by reading the code other devices keep it until a full reload.

**Offline.** Mealie keeps a queue of offline changes in the browser ([code][m-queue]), with bugs around it ([M#5511]). Tandoor users report lost ticks and unclear conflicts ([T#4939], open). This supports the map's choice: readable offline, ticking only with a connection.

**Tidying up.** Mealie keeps the 100 most recent ticked items ([code][m-trim]). Tandoor hides ticked ones after 7 days by default ([setting][t-prefs]).

**Borrow**
- Tandoor's structure: one stored row per source, with its recipe, servings, optional plan entry and ingredient. Add up when reading. Removing a recipe then just removes its rows.
- Add up by ingredient. Same unit: sum. g/kg and ml/l: convert, then sum. Otherwise show side by side: "2 tins + 400 g". No amount: show the name, or "200 g + some" next to a known amount.
- Ticking a line ticks all rows behind it. Anything added later is a new, open line.
- Show on request which recipes a line comes from.
- Plain-text manual items that do **not** create an ingredient.
- A "clear ticked items" button instead of automatic rules.
- Live updates through the existing WebSocket: add a "shopping list changed" data change. This is better than both apps. **Take over the lesson from M#6269:** ignore or cancel reloads while a tick is still being saved.
- Shop sections: one optional section per ingredient and one order for the household. This can wait. Start alphabetically, with ticked items at the bottom.

**Leave out**
- Several lists, supermarkets with their own order, manual positions, postponing items, "at home" flags, offline changes.
- Merging in the database, fuzzy matching of names.

---

## 4. Meal plan, and how it fills the shopping list

**Model.** Both store a date, a recipe *or* text, and a meal type. Tandoor stores servings and a date range ([model][t-plan]). Mealie stores a scale factor, a position within the day and an optional end date ([model][m-plan]). An entry without a recipe is ordinary in both, which matches "eating out".

**Filling the list**

| | Tandoor | Mealie |
|---|---|---|
| Add | One entry at a time, or automatically on creation | A day or the visible range, with a selection dialog |
| Link kept | Yes, to the plan entry | No, only to the recipe |
| Servings changed later | List amounts recalculated, ticked ones included | Nothing happens |
| Recipe swapped later | **Old ingredients stay** (by reading the code) | Nothing happens |
| Entry deleted | Its rows disappear, ticked ones included | Nothing happens |

Sources: Tandoor [plan save][t-plan-save], [list editor][t-edit-servings], [delete rules][t-shop-model]; Mealie [plan routes][m-plan-routes], [planner page][m-planner]. In Mealie's plan routes there is no call to the shopping list at all.

**What users want.** The clearest wish is Tandoor's "put these days on my list" ([T#2384], [T#4938], both open). One commenter calls its absence the only reason they do not use the shopping list. The people asking also want to choose *when* the plan goes to the list, not have it happen on planning. Smaller bugs show that servings must belong to the plan entry and never be reset from the recipe ([T#4830]).

**Borrow**
- Tandoor's link between list rows and plan entry, Mealie's action for a range of days.
- Fill on request: "Add to shopping list" for a day or the shown week, with every ingredient ticked for adding and items you have at home easy to untick. Entries already on the list are marked and not added twice.
- Remember the servings on the entry, starting from the recipe's number.
- **Suggestion** for later changes, only for entries already on the list:
  - *Servings changed:* recalculate open rows. Ticked rows stay; if more is needed, add the difference as a new open row.
  - *Recipe swapped:* remove open rows of the old recipe, add the new ones.
  - *Entry deleted:* remove open rows, keep ticked ones.
  - *Entry moved to another day:* nothing.
  - *Recipe edited afterwards:* nothing; the list keeps what was added. Say so on the screen.

**Leave out**
- Meal types, multi-day entries, times of day, calendar export, random auto-planning with rules, automatic adding on creation.

---

## 5. Cook mode and timers

**Mealie** has a cook mode on the recipe page. Without links between steps and ingredients it shows two columns that scroll separately; with links, each step shows its own ingredients ([page][m-cook]). The mode is part of the address (`?cook=`), so reload and back work ([code][m-cook-query]). A switch keeps the screen on ([code][m-wake]). Complaints: ingredient sections were missing ([M#4773]), and in 2022 opening cook mode deleted the step links ([M#1011]).

**Tandoor** has no separate mode. The recipe page keeps the screen on, and steps can be ticked off ([page][t-view], [step][t-step]). In a discussion asking for a cook mode button, the maintainer replied that the normal page already works well for cooking; the user mainly wanted the screen to stay on ([T-D#4494]).

**Timers.** Both store a duration per step, entered in the editor.
- Mealie only displays it ([code][m-cooktime]); a real timer is an open wish ([M-D#9213]).
- Tandoor has a start button with pause and ±1 minute ([code][t-timer]). It subtracts a second in a loop, so it **stops while the screen is off** ([T#4981], open). At zero only the colour changes; I found no sound.
- Detecting times in text was requested in Tandoor, including "5-10 minutes". The maintainer preferred the step field because text parsing may be unreliable ([T#2318]).

**Borrow**
- Ingredients beside the steps on wide screens, scaled to the chosen servings; tick off ingredients and steps.
- Keep the screen on for as long as cook mode is open. Put cook mode and servings in the address.
- "I cooked this" at the end of cook mode.
- **Suggestion** for timers:
  - Store the *end time* and calculate what is left, so sleep and reload do no harm. Keep running timers in the browser's storage.
  - Turn a detected time in the text into a button. Never start by itself. A wrong match then costs nothing.
  - For "5-10 minutes", start with the lower value and offer to extend.
  - Several timers at once, each named after its step, visible from every step, with a sound at the end.
  - Skip times that make no sense as a timer, such as "overnight" or "2 days".
- Test on a real phone: a web page probably cannot ring reliably while the phone is locked. I did not verify this for iOS or Android.

**Leave out**
- Hand-entered durations, step-to-ingredient links (they need upkeep in every recipe), notes and photos per step, webhooks to other devices.

---

## 6. Recipe images

| | Mealie | Tandoor |
|---|---|---|
| Accepts | Everything common, including HEIC and AVIF | JPEG, PNG, WebP, GIF |
| Stores | WebP in 3 sizes: up to 2048 px, up to 1024 px, 600×600 crop | One file in its original format |
| Resizing | Always re-encoded; only the small crop can be enlarged | Only above 500 KB, always to 1020 px wide |
| Pixel limit | None found in its own code | 15 million |
| Place | One folder per recipe on disk | Media folder, random file name |

Sources: Mealie [sizes and formats][m-img], [saving][m-img-save]; Tandoor [processing][t-img], [upload][t-img-up].

Lessons:
- **Orientation:** phone photos appeared sideways in Mealie ([M#4681]). Both now apply the rotation stored in the photo.
- **Pixel limit:** 15 million refuses a 24-megapixel phone photo, and the user is told the *type* is unsupported.
- **Privacy:** Tandoor strips metadata such as location from small files. I did not verify what Mealie's WebP files keep.
- **Do not destroy the old picture:** Mealie prepares new files next to the old ones and swaps only on success.
- **Caching:** Mealie stores a short key that changes with each upload. After an update, some images were not shown ([M#8271]), and imports stored them under a different ID ([M#8430]).
- **Cropping:** Tandoor 2 users dislike hard crops on the recipe page ([T#3927]).
- More images per recipe is Tandoor's most wanted image feature (18 votes, [T#1446]); we decided on one cover.

**Borrow**
- Detect the format from the content, rotate, remove metadata, re-encode, then replace the old image.
- **Suggestion:** two WebP sizes, about 800 px for cards and 1600 px for the recipe page, never enlarged. Drop the original. Let the browser crop, so changing the layout needs no new files.
- A new random name per upload, saved on the recipe. Browsers may then cache it for good, and no separate key can get out of step.
- Files on disk in one data folder, deleted with the recipe. Back it up together with the database.
- Separate errors for "too large" and "not an image". Allow at least 50 megapixels, with a byte limit.

**Leave out**
- Three or more sizes, original downloads, GIF animation, image editor, external storage, images from a URL or import.

**Open:** whether HEIC is needed. Mealie supports it through an extra library. Many phones convert on upload, but I did not verify this; try it with the household's phones first.

---

## 7. Cooked history, ratings and suggestions

**Cooked history**
- **Tandoor** has a log: recipe, person, date, servings, rating, comment ([model][t-cooklog]). "Last cooked" and "times cooked" are calculated from it, but per person ([code][t-managers]).
- **Mealie** has a timeline of events *and* a separate "last made" date per household ([timeline][m-timeline], [date][m-lastmade]). The two drift apart: deleting an event left the date in place ([M#5801]).
- Each night Mealie also marks recipes from today's plan as made ([code][m-nightly]). Users complained about meals marked that never happened ([M#8243]).
- Sorting and filtering "never made" went wrong repeatedly ([M#4937], [M#9583], open).

**Ratings**
- **Mealie** keeps one record per person and recipe with an optional rating and a favourite flag ([model][m-rating]), and an average on the recipe. Clearing a rating was missing at first ([M#7162]). Rating without opening the editor was an early wish (9 votes, [M#25]).
- **Tandoor** ties the rating to a cooked entry and averages the person's own ([code][t-managers]). Users still asked for a rework showing other people's ratings ([T#1208]).

**Suggestions**
- **Mealie's finder:** pick ingredients, set how many may be missing (API default 5), and get "ready to make" and "missing" groups, with the missing ones named. Fewest missing come first ([code][m-suggest], [query][m-suggest-q], [page][m-finder]). Ingredients that were never linked to a food are not counted.
- **Tandoor's "make now" filter** relies on foods marked as at home, with substitutes ([code][t-managers]).
- For "what to cook today", both mainly offer random picks: Tandoor rows on the start page, Mealie a random plan entry following rules ([code][m-plan-routes]).

**Borrow**
- Tandoor's log as the only source. Date editable (default today), person, optional servings. Entries can be corrected and deleted, and "last cooked" is always calculated for the whole household.
- Mealie's record per person: optional rating plus favourite. Clear a rating by tapping it again. Show the household average next to your own.
- "What can I cook with these": Mealie's two groups, naming the missing ingredients. **Suggestion:** default to at most 2 missing, sorted by fewest missing, then favourites.
- **Suggestion** for "what to cook today": favourites and well-rated recipes first, leaving out what was cooked in the last two weeks; then a few never cooked. Keep the selection the same for the day, with a "show others" button. Show the reason: "Favourite, last cooked 5 weeks ago".
- On a past plan entry, offer "Did you cook this?" as one tap, never automatically.

**Leave out**
- Automatic marking from the plan, "last made" as its own field, photos and comments in a timeline, substitutes, kitchen tools, rule builders.

**Open:** salt, oil and water count as missing unless picked every time. Options are a "never count" flag on the ingredient, or accepting it through the "missing" limit. The flag is not a stock count, but it is close to the pantry the map rules out, so it needs a decision.

---

## Not verified

- Nothing was run. In particular "recipe swapped leaves old ingredients" and "deleted rows stay on other devices" (both Tandoor) come from reading the code; I found no issue confirming them.
- Whether `rorm` 0.12 supports decimal columns. If not, whole thousandths of a unit are an alternative. Check before settling [#66](https://github.com/Falo04/Taverna/issues/66).
- Rust support for reading HEIC, phone behaviour on HEIC upload, and timer sounds on locked phones.
- How often each problem occurs. Votes come from self-selected users of large, multi-household installations.
- `docs/adr/` does not exist on `main`, so there were no ADRs to check the recommendations against.

[T]: https://github.com/TandoorRecipes/recipes/tree/2b5fd97ec41b9c28e516fa8283a4133e488fdca9
[M]: https://github.com/mealie-recipes/mealie/tree/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28
[t-lic]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/LICENSE.md
[m-lic]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/LICENSE
[t-import]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/views/api.py#L2647-L2762
[t-import-resp]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/serializer.py#L2532-L2538
[t-import-403]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/pages/RecipeImportPage.vue#L176-L182
[t-import-page]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/pages/RecipeImportPage.vue#L300-L420
[t-safe]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/HelperFunctions.py#L40-L53
[t-throttle]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/recipes/settings.py#L183
[t-parser]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/ingredient_parser.py#L86-L320
[t-ingredient]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/models.py#L938-L951
[t-recipe]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/models.py#L1088-L1119
[t-servings]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/recipe_url_import.py#L385-L410
[t-desc]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/recipe_url_import.py#L165-L167
[t-convert]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/unit_conversion_helper.py#L7-L159
[t-scale]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/components/display/RecipeView.vue
[t-view]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/components/display/RecipeView.vue
[t-round]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/utils/number_utils.ts#L7-L46
[t-prefs]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/models.py#L531-L547
[t-shop-model]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/models.py#L1294-L1344
[t-line]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/components/display/ShoppingLineItem.vue#L143-L183
[t-edit-servings]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/shopping_helper.py#L150-L212
[t-shop-doc]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/docs/features/shopping.md
[t-sync]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/stores/ShoppingStore.ts
[t-plan]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/models.py#L1268-L1280
[t-plan-save]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/serializer.py#L1731-L1767
[t-step]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/components/display/StepView.vue
[t-timer]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/components/display/Timer.vue#L52-L62
[t-img]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/image_processing.py#L7-L129
[t-img-up]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/views/api.py#L1861-L1903
[t-cooklog]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/models.py#L1489-L1500
[t-managers]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/managers.py
[m-import]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/routes/recipe/recipe_crud_routes.py#L246-L267
[m-dup]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/repos/repository_recipes.py#L122-L157
[m-fetch]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/pkgs/safehttp/fetch.py#L165-L356
[m-tls]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/pkgs/safehttp/fetch.py#L104-L120
[m-scraper]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/scraper/scraper.py
[m-recipe-scraper]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/scraper/recipe_scraper.py
[m-ssrf]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/pkgs/safehttp/transport.py
[m-brute]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/parser_services/brute/process.py#L31-L211
[m-review]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/composables/recipes/use-parse-ingredients-dialog.ts#L59-L130
[m-review-all]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/components/Domain/Recipe/RecipePage/RecipePageParts/RecipeParseDialog/ParseDialogReview.vue
[m-ingredient]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/db/models/recipe/ingredient.py#L508-L525
[m-unit]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/db/models/recipe/ingredient.py#L90-L115
[m-recipe]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/db/models/recipe/recipe.py#L89-L98
[m-convert]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/parser_services/parser_utils/unit_utils.py
[m-scale]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/composables/recipes/use-scaled-amount.ts#L24-L48
[m-round]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/composables/recipes/use-recipe-ingredients.ts#L93-L141
[m-merge]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/household_services/shopping_lists.py#L56-L160
[m-remove]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/household_services/shopping_lists.py#L613-L704
[m-samerecipe]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/household_services/shopping_lists.py#L532-L551
[m-sort]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/composables/shopping-list-page/sub-composables/use-shopping-list-sorting.ts
[m-poll]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/composables/shopping-list-page/sub-composables/use-shopping-list-data.ts
[m-queue]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/composables/shopping-list-page/sub-composables/use-shopping-list-item-actions.ts
[m-trim]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/scheduler/tasks/delete_old_checked_shopping_list_items.py
[m-plan]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/db/models/household/mealplan.py#L55-L74
[m-plan-routes]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/routes/households/controller_mealplan.py
[m-planner]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/pages/household/mealplan/planner.vue
[m-cook]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/components/Domain/Recipe/RecipePage/RecipePage.vue#L142-L220
[m-cook-query]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/composables/recipe-page/use-cook-mode-query.ts
[m-wake]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/components/global/WakelockSwitch.vue
[m-cooktime]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/components/Domain/Recipe/RecipePage/RecipePageParts/CookTime.vue
[m-img]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/pkgs/img/minify.py
[m-img-save]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/recipe/recipe_data_service.py#L86-L107
[m-timeline]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/db/models/recipe/recipe_timeline.py
[m-lastmade]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/db/models/household/household_to_recipe.py#L30
[m-nightly]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/services/scheduler/tasks/create_timeline_events.py
[m-rating]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/db/models/users/user_to_recipe.py#L17-L29
[m-suggest]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/repos/_recipe_suggestions.py#L322-L428
[m-suggest-q]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/mealie/schema/recipe/recipe_suggestion.py#L9-L17
[m-finder]: https://github.com/mealie-recipes/mealie/blob/59af0ca6cf0ae1f1ab5eab75040adf30bb573a28/frontend/app/pages/g/%5BgroupSlug%5D/recipes/finder/index.vue
[M#1011]: https://github.com/mealie-recipes/mealie/issues/1011
[M#1390]: https://github.com/mealie-recipes/mealie/issues/1390
[M#25]: https://github.com/mealie-recipes/mealie/issues/25
[M#4681]: https://github.com/mealie-recipes/mealie/issues/4681
[M#4773]: https://github.com/mealie-recipes/mealie/issues/4773
[M#4937]: https://github.com/mealie-recipes/mealie/issues/4937
[M#5110]: https://github.com/mealie-recipes/mealie/issues/5110
[M#5511]: https://github.com/mealie-recipes/mealie/issues/5511
[M#5801]: https://github.com/mealie-recipes/mealie/issues/5801
[M#6269]: https://github.com/mealie-recipes/mealie/issues/6269
[M#7074]: https://github.com/mealie-recipes/mealie/issues/7074
[M#7162]: https://github.com/mealie-recipes/mealie/issues/7162
[M#7700]: https://github.com/mealie-recipes/mealie/issues/7700
[M#8243]: https://github.com/mealie-recipes/mealie/issues/8243
[M#8271]: https://github.com/mealie-recipes/mealie/issues/8271
[M#8430]: https://github.com/mealie-recipes/mealie/issues/8430
[M#8687]: https://github.com/mealie-recipes/mealie/issues/8687
[M#8758]: https://github.com/mealie-recipes/mealie/issues/8758
[M#9442]: https://github.com/mealie-recipes/mealie/issues/9442
[M#9515]: https://github.com/mealie-recipes/mealie/issues/9515
[M#9522]: https://github.com/mealie-recipes/mealie/issues/9522
[M#9536]: https://github.com/mealie-recipes/mealie/issues/9536
[M#9567]: https://github.com/mealie-recipes/mealie/issues/9567
[M#9583]: https://github.com/mealie-recipes/mealie/issues/9583
[M-D#2989]: https://github.com/mealie-recipes/mealie/discussions/2989
[M-D#6673]: https://github.com/mealie-recipes/mealie/discussions/6673
[M-D#9213]: https://github.com/mealie-recipes/mealie/discussions/9213
[T#1137]: https://github.com/TandoorRecipes/recipes/issues/1137
[T#1208]: https://github.com/TandoorRecipes/recipes/issues/1208
[T#1446]: https://github.com/TandoorRecipes/recipes/issues/1446
[T#1702]: https://github.com/TandoorRecipes/recipes/issues/1702
[T#2318]: https://github.com/TandoorRecipes/recipes/issues/2318
[T#2384]: https://github.com/TandoorRecipes/recipes/issues/2384
[T#2857]: https://github.com/TandoorRecipes/recipes/issues/2857
[T#3927]: https://github.com/TandoorRecipes/recipes/issues/3927
[T#4495]: https://github.com/TandoorRecipes/recipes/issues/4495
[T#4624]: https://github.com/TandoorRecipes/recipes/issues/4624
[T#4768]: https://github.com/TandoorRecipes/recipes/issues/4768
[T#4830]: https://github.com/TandoorRecipes/recipes/issues/4830
[T#4871]: https://github.com/TandoorRecipes/recipes/issues/4871
[T#4938]: https://github.com/TandoorRecipes/recipes/issues/4938
[T#4939]: https://github.com/TandoorRecipes/recipes/issues/4939
[T#4981]: https://github.com/TandoorRecipes/recipes/issues/4981
[T#775]: https://github.com/TandoorRecipes/recipes/issues/775
[T-D#4494]: https://github.com/TandoorRecipes/recipes/discussions/4494
