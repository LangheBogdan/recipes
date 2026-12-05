PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

INSERT INTO recipes (id, slug, title, summary, description, category, cuisine, prep_minutes, cook_minutes, servings, calories, image_path, image_alt, image_width, image_height, created_at) VALUES
  (1, 'pancakes', 'Pancakes', 'Classic fluffy golden pancakes for a warm breakfast or brunch.', 'Classic fluffy pancakes made with simple ingredients like flour, milk, and eggs. These pancakes are light, tender, and perfect for a hearty breakfast or brunch. Cooked in a skillet until golden brown, they pair wonderfully with maple syrup, fresh berries, or a dollop of butter.', 'Breakfast', NULL, 10, 15, '4 servings', NULL, 'pancakes_in_skillet_and_plate.webp', 'Overhead flat-lay food photography of freshly cooked fluffy golden pancakes in a hot skillet and stacked on a warm stoneware plate next to it, with a porous, aerated texture from baking powder, evenly browned on both sides.', 1200, 896, '2026-11-10 09:00:00'),
  (2, 'honey-glazed-chicken-thighs', 'Honey Glazed Chicken Thighs', 'Crispy roasted chicken glazed with honey, citrus, pistachios, and feta.', 'Juicy chicken thighs and drumsticks pan-fried to a golden crisp, then roasted with aromatic oregano, sweet red onions, and bright orange citrus. A drizzle of runny honey creates a sticky glaze that balances perfectly with the tangy squeeze of fresh orange juice. Finished with quartered cherry tomatoes, crunchy pistachios, and crumbled feta cheese, this dish offers a delightful mix of sweet, savory, and tangy flavors in every bite.', 'Dinner', 'Mediterranean', 15, 55, '4 servings', NULL, 'honey_glazed_chicken_thighs_baking.webp', 'Honey Glazed Chicken Thighs', 1200, 896, '2026-11-12 18:00:00'),
  (3, 'blueberry-lime-mint-fizz', 'Blueberry Lime Mint Fizz', 'Sparkling muddled blueberry, lime, and fresh mint refresher.', 'A refreshing and vibrant drink made by muddling fresh blueberries, mint leaves, and zesty lime juice, then topped with ice and sparkling water. The burst of effervescent bubbles combined with the sweet-tart blueberry and cool mint creates a light and invigorating fizz, perfect for a hot day or as a palate-cleansing accompaniment to any meal.', 'Drinks', NULL, 5, 0, '2 glasses', NULL, 'blueberry_lime_mint_fizz.webp', 'Professional food and beverage photography of a refreshing Blueberry Lime Mint Fizz in a tall highball glass, vibrant purple-red gradient sparkling liquid, filled with crushed ice, fresh plump blueberries, thin green lime wheels, and bright green mint sprigs, tiny effervescent bubbles rising to the top, condensation droplets on the glass.', 1200, 896, '2026-11-14 14:00:00'),
  (4, 'creamed-spinach', 'Creamed Spinach', 'Velvety winter side dish of blanched spinach folded into reduced garlic-and-onion cream with freshly grated nutmeg.', 'This delicious winter side dish by chef Josh Emett folds blanched, roughly chopped spinach into gently sweated onion, microplaned garlic, and thick reduced cream, finished with freshly grated nutmeg and sea salt. It pairs effortlessly with any meat dish and is especially good alongside steak.', 'Sides', NULL, 15, 10, '4 servings', NULL, 'creamed_spinach.webp', 'Editorial food photography of warm Creamed Spinach in a rustic speckled stoneware bowl on a natural linen napkin and wooden table, deep green chopped spinach bound in velvety ivory cream topped with freshly grated nutmeg, with a vintage spoon and whole nutmeg nearby.', 1200, 896, '2026-12-05 06:38:05');

INSERT INTO ingredients (id, recipe_id, position, item_text) VALUES
  (1, 1, 1, '250g Type-45 flour.'),
  (2, 1, 2, '30g sugar.'),
  (3, 1, 3, '11g baking powder.'),
  (4, 1, 4, '300ml low-fat (semi-skimmed) milk.'),
  (5, 1, 5, '3 eggs.'),
  (6, 1, 6, 'A pinch of salt.'),
  (7, 1, 7, 'Oil (for cooking).'),
  (8, 2, 1, '1 kg mixed chicken thighs & drumsticks, skin on, bone in.'),
  (9, 2, 2, 'two red onions.'),
  (10, 2, 3, 'one bunch of oregano (20g).'),
  (11, 2, 4, 'two oranges.'),
  (12, 2, 5, '160 g ripe mixed-color cherry tomatoes.'),
  (13, 2, 6, 'two tablespoons of runny honey.'),
  (14, 2, 7, '20 g shelled unsalted pistachios.'),
  (15, 2, 8, '20 g feta cheese.'),
  (16, 3, 1, '1/4 cup blueberries.'),
  (17, 3, 2, '8 to 10 fresh mint leaves.'),
  (18, 3, 3, '2 to 3 teaspoons fresh lime juice.'),
  (19, 3, 4, '1/2 cup ice or more, as desired.'),
  (20, 3, 5, '20 ounces sparkling water.'),
  (21, 4, 1, '1 lb (450 g) spinach, washed and trimmed.'),
  (22, 4, 2, '2 tbsp (30 g) butter.'),
  (23, 4, 3, '1/4 onion, finely chopped (brunoise).'),
  (24, 4, 4, '2 cloves garlic, microplaned.'),
  (25, 4, 5, '1 1/2 cups (360 ml) cream, plus extra if needed.'),
  (26, 4, 6, '1 whole nutmeg, freshly grated (to taste).'),
  (27, 4, 7, 'Sea salt to taste.');

INSERT INTO steps (id, recipe_id, position, title, instruction) VALUES
  (1, 1, 1, 'Mix Dry Ingredients', 'In the bowl of a mixer, combine the flour, sugar, baking powder, and salt.'),
  (2, 1, 2, 'Add Wet Ingredients', 'To the dry ingredients, add the milk and eggs. Mix for about 2 minutes.'),
  (3, 1, 3, 'Heat the Pan', 'Place a skillet or frying pan on high heat. Add a little oil to coat the pan.'),
  (4, 1, 4, 'Cook Pancakes', 'Pour small amounts of batter into the hot pan. Cook the pancakes for about 5 minutes, flipping them halfway through the cooking time.'),
  (5, 1, 5, 'Repeat', 'Continue the process until all the batter has been used.'),
  (6, 2, 1, NULL, 'Preheat the oven to 180°C.'),
  (7, 2, 2, NULL, 'Place the chicken in a large shallow casserole pan and set it on high heat.'),
  (8, 2, 3, NULL, 'Fry the chicken for 10 minutes, ensuring to turn it regularly until it achieves a golden color all over.'),
  (9, 2, 4, NULL, 'During the frying process, peel and roughly chop the onions, and pick the oregano leaves.'),
  (10, 2, 5, NULL, 'Utilize a speed-peeler to strip the peel from the orange directly into the pan.'),
  (11, 2, 6, NULL, 'Add the chopped onions, oregano leaves, and two tablespoons of red wine vinegar to the pan.'),
  (12, 2, 7, NULL, 'Season the contents with salt and black pepper, then mix well.'),
  (13, 2, 8, NULL, 'Ensure the chicken is positioned skin side up in the pan.'),
  (14, 2, 9, NULL, 'Transfer the pan to the preheated oven and roast for 45 minutes, or until the chicken meat easily pulls away from the bone.'),
  (15, 2, 10, NULL, 'After roasting, move the pan to a medium-high heat on the hob.'),
  (16, 2, 11, NULL, 'Squeeze the orange juice into the pan.'),
  (17, 2, 12, NULL, 'Quarter the tomatoes and add them to the pan, allowing the mixture to sizzle and bubble.'),
  (18, 2, 13, NULL, 'Drizzle honey over the chicken.'),
  (19, 2, 14, NULL, 'Finely chop the pistachios and scatter them over the chicken.'),
  (20, 2, 15, NULL, 'Crumble feta cheese over the chicken.'),
  (21, 3, 1, NULL, 'Evenly distribute the blueberries, mint, and lime juice at the bottom of two large glasses.'),
  (22, 3, 2, NULL, 'Mash with a wooden spoon or pestle to release the flavors. (In bartending, this is called muddling.)'),
  (23, 3, 3, NULL, 'Add ice to each glass and fill with the sparkling water.'),
  (24, 3, 4, NULL, 'Stir gently, and add more lime or mint as needed.'),
  (25, 3, 5, NULL, 'Serve immediately.'),
  (26, 4, 1, 'Blanch the Spinach', 'Bring a large pot of water to the boil, add the spinach and blanch for 30 seconds. Tip into a colander and chill under cold running water, then squeeze thoroughly to get rid of all moisture. Once dry, chop roughly.'),
  (27, 4, 2, 'Cook the Cream Base', 'Melt the butter in a pot over a medium heat, add the onion and garlic and sweat down until soft but not coloured, about 3 minutes. Add the cream, bring to a simmer and reduce until thick, 2 to 3 minutes. Finally, add the spinach and cook, stirring, until completely bound together.'),
  (28, 4, 3, 'Season and Adjust', 'Finish by seasoning with grated nutmeg and sea salt. Stir in a little more cream if the consistency needs adjusting.');

INSERT INTO tags (id, slug, name) VALUES
  (1, 'quick-and-easy', 'Quick & Easy'),
  (2, 'sweet', 'Sweet'),
  (3, 'roasted', 'Roasted'),
  (4, 'savory', 'Savory'),
  (5, 'refreshing', 'Refreshing'),
  (6, 'no-cook', 'No-Cook'),
  (7, 'vegetarian', 'Vegetarian'),
  (8, 'winter', 'Winter');

INSERT INTO recipe_tags (recipe_id, tag_id) VALUES
  (1, 1),
  (1, 2),
  (2, 3),
  (2, 4),
  (3, 1),
  (3, 5),
  (3, 6),
  (4, 1),
  (4, 4),
  (4, 7),
  (4, 8);

COMMIT;
