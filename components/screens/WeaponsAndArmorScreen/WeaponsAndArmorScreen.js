import React, { useState, useContext } from 'react';
import { View, Text, ScrollView, StyleSheet, ImageBackground, TouchableOpacity, SafeAreaView } from 'react-native';
import { useCharacter } from '../../CharacterContext';
import energyWeapons from '../../../assets/Equipment/energy_weapons.json';
import weapons from '../../../assets/Equipment/weapons.json';
import { calculateInitiative, calculateDefense, calculateMeleeBonus, calculateMaxHealth } from '../CharacterScreen/logic/characterLogic';
import { getFireRateWithPerk } from '../CharacterScreen/logic/perksLogic';
import styles from '../../../styles';
import { renderTextWithIcons } from './textUtils';
import WeaponModificationModal from './WeaponModificationModal';
import { getItemDisplayName } from '../../../utils/itemUtils';

const HealthCounter = ({ max }) => {
  const { currentHealth, setCurrentHealth } = useCharacter();

  const handleAdjustHealth = (amount) => {
    setCurrentHealth(prev => Math.max(0, Math.min(max, prev + amount)));
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <TouchableOpacity onPress={() => handleAdjustHealth(-1)} style={styles.counterButton}>
        <Text style={styles.counterButtonText}>-</Text>
      </TouchableOpacity>
      <Text style={[styles.counterValue, { minWidth: 50, textAlign: 'center' }]}>{`${currentHealth}/${max}`}</Text>
      <TouchableOpacity onPress={() => handleAdjustHealth(1)} style={styles.counterButton}>
        <Text style={styles.counterButtonText}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const StatBox = ({ title, value, children }) => (
  <View style={localStyles.statBoxContainer}>
    <View style={localStyles.statBoxHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={localStyles.statBoxValueContainer}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
        {title === "Бонус Б.Боя" ? renderTextWithIcons(String(value).replace('{CD}', ' {CD}'), styles.statValue) : <Text style={styles.statValue}>{value}</Text>}
        {children}
      </View>
    </View>
  </View>
);

const ArmorPart = ({ title, subtitle, armorName, clothingName, stats }) => {
  const displayName = [clothingName, armorName].filter(Boolean).join(' / ');

  return (
    <View style={localStyles.armorPartContainer}>
      <View style={[styles.sectionHeader, { flexDirection: 'column', alignItems: 'center', paddingBottom: displayName ? 2 : 4, minHeight: 50 }]}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={[styles.sectionTitle, { fontSize: 12 }]}>{subtitle}</Text>
        {displayName ? <Text style={localStyles.armorItemNameTitle}>{displayName}</Text> : null}
      </View>
      <View style={localStyles.armorStatsContainer}>
        {stats.map((stat, index) => (
          <View key={index} style={[localStyles.armorStatRow, { borderBottomWidth: index === stats.length - 1 ? 0 : 1 }]}>
            <Text style={localStyles.armorStatLabel}>{stat.label}</Text>
            <Text style={localStyles.armorStatValue}>{stat.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const WeaponCard = ({ weapon, onModifyWeapon, displayFireRate }) => {
  const { hasTrait } = useCharacter();
  if (!weapon) {
    return (
      <View style={localStyles.weaponCardContainer}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { textAlign: 'center', width: '100%' }]}>Пустой слот</Text>
        </View>
        <View style={localStyles.emptyWeaponStats}>
          <Text>Оружие не надето</Text>
        </View>
      </View>
    );
  }

  const displayWeapon = weapon;


  const ncrInfantryBonusMap = new Set([
    'Пистолет-пулемёт Томпсона',
    'Боевой карабин',
    'Штурмовая винтовка',
    'Осколочная граната',
    'Боевой нож'
  ]);

  const isNcrInfantryWeapon = displayWeapon && (
    ncrInfantryBonusMap.has(displayWeapon.Name || displayWeapon.Название || displayWeapon.name)
  );

  const baseDamage = displayWeapon['Damage Rating'] || displayWeapon.Урон || 0;
  const damageWithNcr = hasTrait('Пехотинец') && isNcrInfantryWeapon ? baseDamage + 1 : baseDamage;

  const stats = [
    { label: 'ТИП УРОНА', value: displayWeapon['Damage Type'] || displayWeapon['Тип урона'] },
    { label: 'УРОН', value: `${damageWithNcr}` },
    { label: 'ЭФФЕКТ', value: displayWeapon['Damage Effects'] || displayWeapon.Эффекты },
    { label: 'СКОРОСТЬ СТРЕЛЬБЫ', value: displayFireRate },
    { label: 'ДИСТАНЦИЯ', value: displayWeapon.Range || displayWeapon.Дальность || 'C' },
    { label: 'КАЧЕСТВА', value: displayWeapon.Qualities || displayWeapon.Качества },
    { label: 'Модификация', type: 'button' }
  ];

  return (
    <View style={localStyles.weaponCardContainer}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { textAlign: 'center', width: '100%' }]}>{getItemDisplayName(displayWeapon)}</Text>
      </View>
      <View>
        {stats.map((stat, index) => (
          <View key={index} style={[localStyles.weaponStatRow, { borderBottomWidth: 1 }]}>
            <Text style={localStyles.weaponStatLabel}>{stat.label}</Text>
            {stat.type === 'button' ? (
              <TouchableOpacity
                style={localStyles.modificationButton}
                onPress={() => onModifyWeapon(displayWeapon)}
              >
                <Text style={localStyles.modificationButtonText}>+</Text>
              </TouchableOpacity>
            ) : (
              <Text style={localStyles.weaponStatValue}>{stat.value}</Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

const WeaponsAndArmorScreen = () => {
  const {
    attributes,
    equippedArmor,
    equippedWeapons,
    setEquippedWeapons,
    trait,
    level,
    effects,
    origin,
    selectedPerks,
    hasTrait,
    saveModifiedItem,
    equipment,
    setEquipment
  } = useCharacter();

  const [modificationModalVisible, setModificationModalVisible] = useState(false);
  const [selectedWeaponForModification, setSelectedWeaponForModification] = useState(null);

  const handleOpenModificationModal = (weapon) => {
    console.log('handleOpenModificationModal: weapon received:', weapon.Название, weapon);
    setSelectedWeaponForModification(weapon);
    setModificationModalVisible(true);
  };

  const handleCloseModificationModal = () => {
    setModificationModalVisible(false);
    setSelectedWeaponForModification(null);
  };

  const handleApplyModification = (modifiedWeapon) => {
    const updatedWeapons = [...equippedWeapons];
    // Ищем оружие по selectedWeaponForModification, а не по названию модифицированного оружия
    const weaponIndex = updatedWeapons.findIndex(
      (w) => w && selectedWeaponForModification && (
        w.uniqueId === selectedWeaponForModification.uniqueId ||
        (w.Название === selectedWeaponForModification.Название && w.slot === selectedWeaponForModification.slot)
      )
    );
    
    // Логика поиска оружия исправлена - используем selectedWeaponForModification
    
    if (weaponIndex !== -1) {
      const originalWeapon = updatedWeapons[weaponIndex];
      
      // Уменьшаем количество базового предмета в инвентаре только при первой модификации (не модифицированного оружия)
      if (!originalWeapon.uniqueId || !originalWeapon.uniqueId.startsWith('modified-')) {
        if (equipment && equipment.items) {
          const newItems = [...equipment.items];
          const baseItemIndex = newItems.findIndex(item => 
            (item.Название || item.name) === (originalWeapon.Название || originalWeapon.name) && 
            item.itemType === 'weapon' &&
            (!item.uniqueId || (!item.uniqueId.startsWith('modified-') && !item.uniqueId.startsWith('equipped-')))
          );
          
          if (baseItemIndex !== -1 && newItems[baseItemIndex].quantity > 0) {
            newItems[baseItemIndex].quantity -= 1;
            if (newItems[baseItemIndex].quantity <= 0) {
              newItems.splice(baseItemIndex, 1);
            }
            setEquipment(prev => ({ ...prev, items: newItems }));
          }
        }
      }
      
      // Save the modification to the context
      saveModifiedItem(originalWeapon, modifiedWeapon);

      // Update the equipped weapon
      updatedWeapons[weaponIndex] = modifiedWeapon;
      setEquippedWeapons(updatedWeapons);
    }
    handleCloseModificationModal();
  };

  const initiative = calculateInitiative(attributes);
  const defense = calculateDefense(attributes);
  const meleeBonus = calculateMeleeBonus(attributes);
  const maxHealth = calculateMaxHealth(attributes, level);

  const hasRadImmunity = effects.includes('Иммунитет к радиации') || origin?.immunity?.radiation;
  const hasPoisonImmunity = effects.includes('Иммунитет к ядам') || origin?.immunity?.poison;

  const renderArmorPart = (slotKey) => {
    const configs = {
      head: { title: 'Голова', subtitle: '1-3' },
      body: { title: 'Торс', subtitle: '4-11' },
      leftArm: { title: 'Л.Рука', subtitle: '12-15' },
      rightArm: { title: 'П.Рука', subtitle: '16-18' },
      leftLeg: { title: 'Л.Нога', subtitle: '19' },
      rightLeg: { title: 'П.Нога', subtitle: '20' },
    };

    const config = configs[slotKey];
    const armorItem = equippedArmor[slotKey].armor;
    const clothingItem = equippedArmor[slotKey].clothing;

    const physDef = (armorItem?.phys_def || 0) + (clothingItem?.phys_def || 0);
    const energyDef = (armorItem?.energy_def || 0) + (clothingItem?.energy_def || 0);
    const radDef = (armorItem?.rad_def || 0) + (clothingItem?.rad_def || 0);

    const stats = [
      { label: 'Физ.Су', value: physDef > 0 ? physDef : '00' },
      { label: 'Эн.Су', value: energyDef > 0 ? energyDef : '00' },
      { label: 'Рад.Су', value: hasRadImmunity ? '∞' : (radDef > 0 ? radDef : '00') },
    ];

    return (
      <ArmorPart
        key={slotKey}
        title={config.title}
        subtitle={config.subtitle}
        armorName={armorItem?.Название}
        clothingName={clothingItem?.Название}
        stats={stats}
      />
    );
  };

  return (
    <ImageBackground
      source={require('../../../assets/bg.png')}
      style={localStyles.background}
      imageStyle={{ opacity: 0.3 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView style={{ backgroundColor: 'transparent' }} contentContainerStyle={[styles.scrollContent, { paddingHorizontal: '2.5%' }]}>
          <View style={{ marginBottom: 16 }}>
            <View style={localStyles.statsRow}>
              <StatBox title="Инициатива" value={initiative} />
              <StatBox title="Защита" value={defense} />
              <StatBox title="Бонус Б.Боя" value={meleeBonus} />
            </View>
            <View style={[localStyles.statsRow, { marginTop: 8 }]}>
              <StatBox title="Зависимость" />
              <StatBox title="Сопр. Яду" value={hasPoisonImmunity ? '∞' : '0'} />
              <StatBox title="Здоровье" max={maxHealth}>
                <HealthCounter max={maxHealth} />
              </StatBox>
            </View>
          </View>

          <View style={{ marginBottom: 16 }}>
            <View style={localStyles.statsRow}>
              {renderArmorPart('leftArm')}
              {renderArmorPart('head')}
              {renderArmorPart('rightArm')}
            </View>
            <View style={[localStyles.statsRow, { marginTop: 8 }]}>
              {renderArmorPart('leftLeg')}
              {renderArmorPart('body')}
              {renderArmorPart('rightLeg')}
            </View>
          </View>

          <View>
            <View style={localStyles.statsRow}>
              {equippedWeapons.map((weapon, index) => {
                const { displayFireRate } = getFireRateWithPerk(weapon, selectedPerks, hasTrait);
                return (
                  <WeaponCard
                    key={index}
                    weapon={weapon}
                    onModifyWeapon={handleOpenModificationModal}
                    displayFireRate={displayFireRate}
                  />
                );
              })}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      <WeaponModificationModal
        visible={modificationModalVisible}
        onClose={handleCloseModificationModal}
        weapon={selectedWeaponForModification}
        onApplyModification={handleApplyModification}
      />
    </ImageBackground>
  );
};

const localStyles = StyleSheet.create({
  background: {
    flex: 1,
    paddingHorizontal: 10,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  statBoxContainer: {
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#5a5a5a',
    borderRadius: 5,
    flexDirection: 'column',
  },
  statBoxHeader: {
    backgroundColor: '#000',
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  statBoxValueContainer: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  armorItemNameTitle: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 2,
    paddingHorizontal: 4,
    textAlign: 'center',
    flexWrap: 'wrap',
    width: '100%',
  },
  armorPartContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  armorStatsContainer: {
    borderWidth: 1,
    borderColor: '#5a5a5a',
    borderTopWidth: 0,
    borderRadius: 5,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    overflow: 'hidden'
  },
  armorStatRow: {
    flexDirection: 'row',
    borderBottomColor: '#5a5a5a',
  },
  armorStatLabel: {
    color: styles.derivedTitle.color,
    fontSize: styles.derivedTitle.fontSize,
    flex: 1,
    padding: 5,
    backgroundColor: '#fce5cd'
  },
  armorStatValue: {
    color: styles.derivedValue.color,
    fontWeight: styles.derivedValue.fontWeight,
    fontSize: 12,
    padding: 5,
    minWidth: 40,
    textAlign: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#5a5a5a',
    backgroundColor: '#fff'
  },
  weaponCardContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  emptyWeaponStats: {
    borderWidth: 1,
    borderColor: '#5a5a5a',
    borderTopWidth: 0,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eee',
    minHeight: 100,
  },
  weaponStatRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#5a5a5a',
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  weaponStatLabel: {
    backgroundColor: '#333',
    color: '#fff',
    fontWeight: 'bold',
    flex: 1,
    padding: 8,
    fontSize: 12,
  },
  weaponStatValue: {
    flex: 1,
    padding: 8,
    fontSize: 12,
    borderLeftWidth: 1,
    borderColor: '#5a5a5a',
    backgroundColor: '#fff',
    textAlign: 'center'
  },
  modificationButton: {
    flex: 1,
    padding: 8,
    borderLeftWidth: 1,
    borderColor: '#5a5a5a',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modificationButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  }
});

export default WeaponsAndArmorScreen;