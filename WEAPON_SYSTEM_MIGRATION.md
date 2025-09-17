# Миграция системы оружия на референсную структуру

## Выполненные изменения

### 1. Новые файлы данных
- `assets/Equipment/weapons.json` - полная база оружия из референса (101 единица)
- `assets/Equipment/weapon_mods.json` - полная база модификаций из референса (197 модификаций)

### 2. Новая структура данных оружия
**Старая структура:**
```json
{
  "Название": "Пистолет 10мм",
  "Урон": 4,
  "Скорость стрельбы": 2,
  "Эффекты": "–",
  "Качества": "Вплотную, Надёжный"
}
```

**Новая структура (референс):**
```json
{
  "id": "weapon_002",
  "Name": "Пистолет 10мм",
  "Damage Rating": 4,
  "Rate of Fire": 2,
  "Damage Effects": "",
  "Qualities": "Close Quarters, Reliable",
  "Weapon Type": "Small Guns",
  "Range": "C",
  "Weight": "4",
  "Cost": 50,
  "Rarity": 1
}
```

### 3. Новая структура модификаций
**Старая структура:**
```json
{
  "Ресивер": {
    "Укреплённый": {
      "Префикс имени": "Укреплённый",
      "Эффекты": "+1 урона"
    }
  }
}
```

**Новая структура (референс):**
```json
{
  "id": "mod_004",
  "Name": "Укреплённый",
  "Prefix": "Укреплённый",
  "Slot": "Receivers",
  "Effects": "plus 1 CD Damage",
  "EffectDescription": "Урон +1 БК",
  "applies_to_ids": ["weapon_001", "weapon_002"]
}
```

### 4. Обновленные компоненты

#### Утилиты
- `utils/weaponAdapter.js` - адаптер для совместимости старой и новой систем
- `components/screens/WeaponsAndArmorScreen/weaponModificationUtils.js` - полностью переписан под новую систему

#### Компоненты интерфейса
- `components/screens/WeaponsAndArmorScreen/WeaponModificationModal.js` - обновлен под новую систему
- `components/screens/WeaponsAndArmorScreen/WeaponsAndArmorScreen.js` - добавлена поддержка адаптера
- `components/screens/InventoryScreen/InventoryScreen.js` - обновлены импорты и использование адаптера
- `components/screens/CharacterScreen/logic/perksLogic.js` - обновлена работа с новыми полями

### 5. Ключевые улучшения

#### Система ID
- Каждое оружие имеет уникальный ID (`weapon_001`, `weapon_002`, etc.)
- Каждая модификация имеет уникальный ID (`mod_001`, `mod_002`, etc.)
- Модификации привязаны к оружию через поле `applies_to_ids`

#### Улучшенная система модификаций
- Модификации группируются по слотам (Receivers, Barrels, Sights, etc.)
- Четкое описание эффектов на русском языке в поле `EffectDescription`
- Поддержка сложности, требований к перкам, материалов

#### Обратная совместимость
- Адаптер `weaponAdapter.js` обеспечивает работу со старыми данными
- Функции `getWeaponName()`, `getWeaponDamage()` и др. работают с обеими системами

### 6. Удаленные файлы
- `assets/Equipment/light_weapons.json` (заменен на `weapons.json`)
- `assets/Equipment/light_weapon_mods.json` (заменен на `weapon_mods.json`)
- `assets/Equipment/light_weapons_fixed.json` (временный файл)

## Результат

Система полностью переведена на референсную структуру данных с сохранением обратной совместимости. Теперь доступно:
- 101 единица оружия из официального референса
- 197 модификаций с детальным описанием
- Улучшенная система совместимости модификаций
- Более точная система эффектов и характеристик

Все существующие сохранения персонажей должны продолжать работать благодаря адаптеру совместимости.