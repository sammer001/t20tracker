-- CreateIndex
CREATE INDEX IF NOT EXISTS "characters_user_id_idx" ON "characters"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "character_classes_class_id_idx" ON "character_classes"("class_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "character_inventory_character_id_idx" ON "character_inventory"("character_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "character_inventory_item_id_idx" ON "character_inventory"("item_id");
