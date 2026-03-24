CREATE TABLE IF NOT EXISTS hs_checklist_template (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  template jsonb NOT NULL,
  updated_at timestamp NOT NULL DEFAULT now(),
  updated_by text
);

INSERT INTO hs_checklist_template (template)
SELECT '[
  {"category":"General","items":["Correct Food Allergies Signage is displayed (Allergen Matrix or ''Please Ask for information on Allergens'' sign)","First Aid kit onsite (blue plasters & burns kit) — required if utilising knives or open flames","Floor matting is installed within the stall (all hot food traders)","Safe distance and protection from customers and cooking equipment (open flame, heat sources, hot liquids). Warning signs used where applicable","RFF Policy maintained (approved food offer / no artificial drinks / biodegradable or compostable packaging & cutlery)","Aprons / Protective Clothing — clean at start of each day, used only for food handling, disposable or cloth (required for all traders handling open food)","Sneeze Guards / Food Covers — clear acrylic or glass sneeze guards, lidded containers or display cases for all open ready-to-eat food"]},
  {"category":"Food Hygiene / Food Safety","items":["Fridge Temperature Checks — cold boxes/fridges maintained between 1–8°C (1–5°C good practice), records made at least 2x per day","Freezer Temperature Checks — freezers maintained at -18°C minimum, records made at least 2x per day","Cooked Food — temperature sheets reviewed, checks recorded every 1.5–2h or per batch, 73°C internal temp (or 70°C held for 2+ mins)","Hot Holding — temperature sheets reviewed, checks recorded 3x per day, food held above +63°C, discarded after 2h period"]},
  {"category":"High-Risk Food Traders","items":["Dedicated hand-wash sink available","Hot water available at hand-wash station","Handwash soap available at hand-wash station"]},
  {"category":"Gas","items":["Correct fire extinguisher for GAS (min 6kg Powder)","Gas fittings/connections — pipes attached with crimps NOT jubilee clips","Gas pipes in good condition — not worn, cracked, holes or DIY repairs (e.g. tape)","Appropriate spanners onsite","Gas check sprays onsite","Gas bottle on flat firm ground","Gas bottle 1m or more away from ignition sources/appliances"]},
  {"category":"Electrical Equipment","items":["Correct fire extinguisher for ELECTRICS (min 2kg CO2/Powder)","All electrical equipment is PAT tested (check for PAT sticker, unless appliance less than one year old)","No exposed cabling (coloured insulation/copper wire) — TURN OFF POWER if exposed copper wire found","Setup is fit for purpose — no excessive level of equipment (e.g. 6000W fryer in 3000W rated plug is NOT acceptable)"]},
  {"category":"Fire Fighting Equipment","items":["Electrical Appliances — min 2kg CO2/Powder extinguisher present","Gas Appliances — min 6kg Powder extinguisher present","Oil Appliances / Fryers — min 6kg wet chemical and fire blanket present"]},
  {"category":"Low-Risk Food Traders","items":["Hand wash available (minimum cold water, soap and basin) — if preparing and handling foods","Using tongs and/or gloves (Nitrile, Latex & Powder free) for all food handling","No hand washing required for wrapped/packaged items only","Regular temperature controls (if using cold storage — check time sheets)"]},
  {"category":"Alcohol Traders","items":["Alcohol Signage displayed (legal serving measures & under-18s notice / Challenge 21)"]}
]'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM hs_checklist_template);
