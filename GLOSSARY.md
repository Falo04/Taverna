# RecipeApp

A shared recipe collection: users write recipes, tag them, and list the ingredients each one needs.

## Language

### Recipes

**Recipe**:
A dish written down with a name, a description, its recipe ingredients, its steps and its tags.
_Avoid_: dish, meal

**Ingredient**:
A named foodstuff ("tomato") that any number of recipes can use. Recipes are filtered by ingredients.
_Avoid_: food, item

**Recipe ingredient**:
An ingredient inside one recipe, with an amount if the recipe names one ("200 g tomato", "6 oranges", "salt").
_Avoid_: ingredient line, item, entry

**Amount**:
How much of an ingredient a recipe needs: a number or a range ("2-3"), with or without a unit.
_Avoid_: quantity

**Unit**:
What an amount is measured in ("gram", "tablespoon", "bunch"). Counted ingredients ("6 oranges") have none.
_Avoid_: measure, piece

**Servings**:
How many people a recipe feeds or how many pieces it makes, as written: a whole number. Its amounts are scaled from it.
_Avoid_: yield, portions

**Step**:
One numbered instruction in a recipe's preparation.
_Avoid_: instruction, direction

**Tag**:
A coloured label used to group recipes ("vegetarian", "quick").
_Avoid_: category, label

### Import

**Recipe import**:
Reading a recipe from another website's page into the create form, where the user reviews it before saving.
_Avoid_: scrape, crawl

**Source URL**:
The address of the page a recipe was imported from. Only a recipe import sets it, so a recipe without one was written by hand.
_Avoid_: original URL, link

### People

**Household**:
Everyone who can sign in to one Taverna installation. A household shares its recipes, meal plan and shopping list; an installation has exactly one.
_Avoid_: group, space, team, family

### Sync

**Data change**:
A notice that one kind of data (recipes, tags or ingredients) changed, without naming which record. The server sends one to every connected client after a write is committed.
_Avoid_: event, update, invalidation, websocket message
