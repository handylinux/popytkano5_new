import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ImageBackground, SafeAreaView, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useCharacter } from '../../CharacterContext';
import AddWeaponModal from './modals/AddWeaponModal';
import CapsModal from './modals/CapsModal';
import SellItemModal from './modals/SellItemModal';
import AddItemModal from './modals/AddItemModal';

import allLightWeapons from '../../../assets/Equipment/light_weapons.json';
import heavyWeapons from '../../../assets/Equipment/heavy_weapons.json';
import energyWeapons from '../../../assets/Equipment/energy_weapons.json';
import meleeWeapons from '../../../assets/Equipment/melee_weapons.json';
import allArmor from '../../../assets/Equipment/armor.json';
import allClothes from '../../../assets/Equipment/Clothes.json';
import allChems from '../../../assets/Equipment/chems.json';
import { calculateMaxHealth } from '../CharacterScreen/logic/characterLogic';

const CapsSection = ({ caps, onAdd, onSubtract }) => (
  <View style={styles.capsContainer}>
    <Text style={styles.capsLabel}>Крышки</Text>
    <TouchableOpacity style={styles.capsButton} onPress={onSubtract}>
      <Text style={styles.capsButtonText}>↓ Списать</Text>
    </TouchableOpacity>
    <Text style={styles.capsValue}>{caps}</Text>
    <TouchableOpacity style={styles.capsButton} onPress={onAdd}>
      <Text style={styles.capsButtonText}>↑ Внести</Text>
    </TouchableOpacity>
  </View>
);

const InventoryScreen = () => {
  const { 
    equipment, setEquipment, 
    equippedWeapons, setEquippedWeapons, 
    equippedArmor, setEquippedArmor,
    caps, setCaps,
    attributes, level,
    currentHealth, setCurrentHealth,
    saveModifiedItem,
    getModifiedItem
  } = useCharacter();
  
  const [isAddWeaponModalVisible, setIsAddWeaponModalVisible] = useState(false);
  const [isCapsModalVisible, setIsCapsModalVisible] = useState(false);
  const [capsOperationType, setCapsOperationType] = useState('add');
  const [isSellModalVisible, setIsSellModalVisible] = useState(false);
  const [selectedItemForSale, setSelectedItemForSale] = useState(null);
  const [isAddItemModalVisible, setAddItemModalVisible] = useState(false);

  const handleOpenCapsModal = (type) => {
    setCapsOperationType(type);
    setIsCapsModalVisible(true);
  };

  const handleSaveCaps = (amount) => {
    if (capsOperationType === 'add') {
      setCaps(prev => prev + amount);
    } else {
      setCaps(prev => Math.max(0, prev - amount));
    }
  };

  const handleApplyChem = (item) => {
    if (!item.itemType) {
      item = { ...item, itemType: 'chem' };
    }
    
    Alert.alert(
      "Применение химиката",
      `Вы хотите применить ${item.Name || item.Название || item.name} на себя или другого персонажа?`,
      [
        { text: "Отмена", style: "cancel" },
        { 
          text: "На себя", 
          onPress: () => {
            if (item.healAmount) {
              const maxHealth = calculateMaxHealth(attributes, level);
              const healAmount = item.healAmount;
              const newHealth = Math.min(maxHealth, currentHealth + healAmount);
              setCurrentHealth(newHealth);
              Alert.alert("Успешно", `Восстановлено ${healAmount} единиц здоровья.`);
            } else {
              Alert.alert("Применено", `${item.Name || item.Название || item.name} применен на вас.`);
            }
            handleRemoveItem(item, 1);
          } 
        },
        { 
          text: "На другого", 
          onPress: () => {
            Alert.alert("Применено", `${item.Name || item.Название || item.name} применен на другого персонажа.`);
            handleRemoveItem(item, 1);
          } 
        }
      ]
    );
  };
  
  const handleRemoveItem = (itemToRemove, quantity) => {
    const newItems = [...(equipment?.items || [])];
    const itemIndex = newItems.findIndex(i => 
      (i.Name || i.Название || i.name) === (itemToRemove.Name || itemToRemove.Название || itemToRemove.name)
    );
    
    if (itemIndex > -1) {
      const itemWithType = {
        ...newItems[itemIndex],
        itemType: newItems[itemIndex].itemType || 'weapon'
      };
      const modifiedItem = getModifiedItem(itemWithType);
      newItems[itemIndex] = modifiedItem;
      newItems[itemIndex].quantity -= quantity;
      
      if (newItems[itemIndex].quantity <= 0) {
        newItems.splice(itemIndex, 1);
      }
      updateInventoryItems(newItems);
    }
  };

  const handleSellItem = (item) => {
    setSelectedItemForSale(item);
    setIsSellModalVisible(true);
  };

  const handleConfirmSale = (quantity, finalPrice) => {
    setCaps(prev => prev + finalPrice);

    const newItems = [...(equipment?.items || [])];
    const itemIndex = newItems.findIndex(i => (i.Name || i.Название || i.name) === (selectedItemForSale.Name || selectedItemForSale.Название || selectedItemForSale.name));

    if (itemIndex > -1) {
      const itemWithType = {
        ...newItems[itemIndex],
        itemType: newItems[itemIndex].itemType || 'weapon'
      };
      const modifiedItem = getModifiedItem(itemWithType);
      newItems[itemIndex] = modifiedItem;
      newItems[itemIndex].quantity -= quantity;
      
      if (newItems[itemIndex].quantity <= 0) {
        newItems.splice(itemIndex, 1);
      }
    }
    
    setEquipment(prev => ({ ...prev, items: newItems }));
    setIsSellModalVisible(false);
    setSelectedItemForSale(null);
  };
    
  const updateInventoryItems = (newItems) => {
    setEquipment(prev => ({
        ...(prev || {}),
        items: newItems,
    }));
  };

  const handleAddItem = (item) => {
    const newItems = equipment?.items ? [...equipment.items] : [];
    const existingItemIndex = newItems.findIndex(existingItem => (existingItem.Name || existingItem.Название || existingItem.name) === (item.Name || item.Название || item.name));

    if (existingItemIndex > -1) {
        newItems[existingItemIndex].quantity += 1;
    } else {
        const itemWithType = {
          ...item,
          itemType: item.itemType || 'weapon',
          quantity: 1
        };
        newItems.push(itemWithType);
    }
    updateInventoryItems(newItems);
  };

  const getSlotsForArea = (area) => {
    const slots = [];
    if (!area) return slots;
    if (area.includes('Голова')) slots.push('head');
    if (area.includes('Тело')) slots.push('body');
    if (area.includes('Руки') || area.includes('Рука')) {
        slots.push('leftArm', 'rightArm');
    }
    if (area.includes('Ноги') || area.includes('Нога')) {
        slots.push('leftLeg', 'rightLeg');
    }
    return slots;
  };

  const handleEquipWeapon = (weaponToEquip) => {
    const weaponWithType = {
      ...weaponToEquip,
      itemType: weaponToEquip.itemType || 'weapon'
    };
    
    const isModified = weaponToEquip.uniqueId && weaponToEquip.uniqueId.startsWith('modified-');
    const displayWeapon = weaponToEquip;
    const itemName = displayWeapon.Name || displayWeapon.Название || displayWeapon.name;
    
    const totalOwned = equipment.items.find(i => (i.Name || i.Название || i.name) === itemName)?.quantity || 0;
    const alreadyEquippedCount = equippedWeapons.filter(w => w && (w.Name || w.Название || w.name) === itemName).length;

    if (totalOwned <= alreadyEquippedCount) {
        Alert.alert("Ошибка", "Нет доступных предметов для экипировки.");
        return;
    }

    const freeSlotIndex = equippedWeapons.findIndex(w => w === null);
    
    const equipAction = (index) => {
        setEquippedWeapons(prev => {
            const newEquipped = [...prev];
            const weaponToEquip = {
              ...displayWeapon,
              itemType: 'weapon'
            };
            newEquipped[index] = weaponToEquip;
            return newEquipped;
        });
        
        const newItems = equipment?.items ? [...equipment.items] : [];
        const itemIndex = newItems.findIndex(i => (i.Name || i.Название || i.name) === itemName);
        
        if (itemIndex !== -1) {
            newItems[itemIndex].quantity -= 1;
            if (newItems[itemIndex].quantity <= 0) {
                newItems.splice(itemIndex, 1);
            }
            updateInventoryItems(newItems);
        }
    };

    if (freeSlotIndex !== -1) {
        equipAction(freeSlotIndex);
    } else {
      if (typeof window !== 'undefined' && window.confirm) {
        if (window.confirm("Заменить оружие 1?")) {
          equipAction(0);
        }
      } else {
        Alert.alert(
          "Заменить оружие", "Какое оружие вы хотите заменить?",
          [
            { text: "Оружие 1", onPress: () => equipAction(0) },
            { text: "Оружие 2", onPress: () => equipAction(1) },
            { text: "Отмена", style: "cancel" }
          ]
        );
      }
    }
  };

  const handleUnequipWeapon = (weapon, slot) => {
    setEquippedWeapons(prev => {
        const newEquipped = [...prev];
        if (newEquipped[slot] && (newEquipped[slot].uniqueId === weapon.uniqueId || (newEquipped[slot].Name || newEquipped[slot].Название || newEquipped[slot].name) === (weapon.Name || weapon.Название || weapon.name))) {
            const isModified = newEquipped[slot].uniqueId && newEquipped[slot].uniqueId.startsWith('modified-');
            const newItems = equipment?.items ? [...equipment.items] : [];
            
            if (isModified) {
              const weaponToAdd = {
                ...newEquipped[slot],
                quantity: 1,
                itemType: 'weapon',
                uniqueId: `modified-${Date.now()}-${Math.random()}`
              };
              newItems.push(weaponToAdd);
            } else {
              const originalWeaponIndex = newItems.findIndex(item => 
                (item.Name || item.Название || item.name) === (newEquipped[slot].Name || newEquipped[slot].Название || newEquipped[slot].name) && 
                item.itemType === 'weapon' &&
                (!item.uniqueId || !item.uniqueId.startsWith('modified-'))
              );
              if (originalWeaponIndex !== -1) {
                newItems[originalWeaponIndex].quantity += 1;
              } else {
                const weaponToAdd = {
                  ...newEquipped[slot],
                  quantity: 1,
                  itemType: 'weapon'
                };
                newItems.push(weaponToAdd);
              }
            }
            
            updateInventoryItems(newItems);
            newEquipped[slot] = null;
        }
        return newEquipped;
    });
  };

  const handleEquipArmor = (itemToEquip) => {
    const { protected_area } = itemToEquip;
    const slotsToOccupy = getSlotsForArea(protected_area);
    const currentEquipped = equippedArmor;
    const itemsToUnequip = new Set();

    const itemType = itemToEquip.itemType;
    const itemClothingType = itemToEquip.clothingType;

    if (itemType === 'clothing') {
        if (itemClothingType === 'suit') {
            slotsToOccupy.forEach(slot => {
                if (currentEquipped[slot].clothing) itemsToUnequip.add(currentEquipped[slot].clothing);
                if (currentEquipped[slot].armor?.clothingType === 'outfit') itemsToUnequip.add(currentEquipped[slot].armor);
            });
        } else {
            slotsToOccupy.forEach(slot => {
                if (currentEquipped[slot].clothing) itemsToUnequip.add(currentEquipped[slot].clothing);
                if (currentEquipped[slot].armor) itemsToUnequip.add(currentEquipped[slot].armor);
            });
        }
    } else if (itemType === 'armor') {
        slotsToOccupy.forEach(slot => {
            if (currentEquipped[slot].armor) itemsToUnequip.add(currentEquipped[slot].armor);
        });
    } else if (itemType === 'outfit') {
        slotsToOccupy.forEach(slot => {
            if (currentEquipped[slot].clothing) itemsToUnequip.add(currentEquipped[slot].clothing);
            if (currentEquipped[slot].armor) itemsToUnequip.add(currentEquipped[slot].armor);
        });
    }

    const performEquip = () => {
        const finalEquipped = JSON.parse(JSON.stringify(currentEquipped));
        itemsToUnequip.forEach(item => {
            const itemNameToRemove = item.Name || item.Название || item.name;
            const itemSlots = getSlotsForArea(item.protected_area);
            itemSlots.forEach(slot => {
                if (finalEquipped[slot].clothing?.name === itemNameToRemove || finalEquipped[slot].clothing?.Название === itemNameToRemove) {
                    finalEquipped[slot].clothing = null;
                }
                if (finalEquipped[slot].armor?.name === itemNameToRemove || finalEquipped[slot].armor?.Название === itemNameToRemove) {
                    finalEquipped[slot].armor = null;
                }
            });
        });

        const targetSlotType = (itemToEquip.itemType === 'clothing') ? 'clothing' : 'armor';
        slotsToOccupy.forEach(slot => {
            finalEquipped[slot][targetSlotType] = itemToEquip;
        });

        setEquippedArmor(finalEquipped);
    };

    if (itemsToUnequip.size > 0) {
        if (typeof window !== 'undefined' && window.confirm) {
            if (window.confirm("Надетые предметы будут сняты, чтобы освободить место. Продолжить?")) {
                performEquip();
            }
        } else {
            Alert.alert(
                "Замена экипировки", 
                "Надетые предметы будут сняты, чтобы освободить место. Продолжить?", 
                [
                    { text: "Отмена", style: "cancel" },
                    { text: "Да", onPress: performEquip },
                ]
            );
        }
    } else {
        performEquip();
    }
  };

  const handleUnequipArmor = (itemToUnequip) => {
    const { protected_area, clothingType } = itemToUnequip;
    const slotsToClear = getSlotsForArea(protected_area);

    setEquippedArmor(prevEquipped => {
        const newEquipped = JSON.parse(JSON.stringify(prevEquipped));
        slotsToClear.forEach(slot => {
            const itemType = itemToUnequip.itemType;
            if (itemType === 'clothing') {
                if (newEquipped[slot].clothing && (newEquipped[slot].clothing.Name || newEquipped[slot].clothing.Название || newEquipped[slot].clothing.name) === (itemToUnequip.Name || itemToUnequip.Название || itemToUnequip.name)) {
                    newEquipped[slot].clothing = null;
                }
            } else if (itemType === 'armor') {
                if (newEquipped[slot].armor && (newEquipped[slot].armor.Name || newEquipped[slot].armor.Название || newEquipped[slot].armor.name) === (itemToUnequip.Name || itemToUnequip.Название || itemToUnequip.name)) {
                    newEquipped[slot].armor = null;
                }
            } else if (itemType === 'outfit') {
                if (newEquipped[slot].clothing && (newEquipped[slot].clothing.Name || newEquipped[slot].clothing.Название || newEquipped[slot].clothing.name) === (itemToUnequip.Name || itemToUnequip.Название || itemToUnequip.name)) {
                    newEquipped[slot].clothing = null;
                }
                if (newEquipped[slot].armor && (newEquipped[slot].armor.Name || newEquipped[slot].armor.Название || newEquipped[slot].armor.name) === (itemToUnequip.Name || itemToUnequip.Название || itemToUnequip.name)) {
                    newEquipped[slot].armor = null;
                }
            }
        });
        return newEquipped;
    });
  };
  
  const displayItems = useMemo(() => {
    if (!equipment?.items) return [];

    const equippedItemsList = [];
    const processedItemNames = new Set(); 

    (equippedWeapons || []).forEach((w, i) => {
        if (w) {
            const weaponWithType = {
              ...w,
              itemType: w.itemType || 'weapon'
            };
            const modifiedWeapon = getModifiedItem(weaponWithType);
            const displayWeapon = modifiedWeapon || w;
            
            const equippedWeapon = {
              ...displayWeapon,
              itemType: w.itemType || 'weapon',
              isEquipped: true, 
              quantity: 1, 
              slot: i, 
              uniqueId: `weapon-${w.Name || w.Название || w.name}-${i}`
            };
            equippedItemsList.push(equippedWeapon);
        }
    });

    const equippedArmorItems = new Map(); 
    Object.entries(equippedArmor).forEach(([slotKey, slotData]) => {
        const processItem = (item, type) => {
            if (!item) return;

            const itemName = item.Name || item.Название || item.name;
            if (equippedArmorItems.has(itemName)) {
                const existing = equippedArmorItems.get(itemName);
                existing.count++;
            } else {
                equippedArmorItems.set(itemName, {
                    item: { 
                        ...item, 
                        itemType: item.itemType || type,
                        isEquipped: true, 
                        quantity: 1, 
                        slot: slotKey, 
                        uniqueId: `${type}-${itemName}` 
                    },
                    count: 1,
                    type: type
                });
            }
        };

        processItem(slotData.clothing, 'clothing');
        processItem(slotData.armor, 'armor');
    });

    equippedArmorItems.forEach(({ item, count, type }) => {
        const itemWithType = {
          ...item,
          itemType: item.itemType || type
        };
        const modifiedItem = getModifiedItem(itemWithType);
        const displayItem = modifiedItem || item;
        
        equippedItemsList.push({
            ...displayItem,
            quantity: count,
            uniqueId: `${type}-${item.Name || item.Название || item.name}`
        });
    });

    const inventoryItemsList = (equipment.items || [])
        .map(item => {
            const itemName = item.Name || item.Название || item.name;
            const isModified = item.uniqueId && item.uniqueId.startsWith('modified-');
            const displayItem = item;
            const equippedCount = equippedItemsList.filter(equippedItem => {
                const equippedName = equippedItem.Name || equippedItem.Название || equippedItem.name;
                if (isModified) {
                  return equippedName === itemName;
                } else {
                  return equippedName === itemName && (!equippedItem.uniqueId || !equippedItem.uniqueId.startsWith('modified-'));
                }
            }).length;
            const remainingQuantity = item.quantity - equippedCount;

            if (remainingQuantity > 0) {
                return {
                    ...displayItem,
                    itemType: item.itemType || 'weapon',
                    quantity: remainingQuantity,
                    isEquipped: false,
                    uniqueId: isModified ? item.uniqueId || `inv-modified-${itemName}` : `inv-stack-${itemName}`
                };
            }
            return null;
        })
        .filter(Boolean);

    return [...equippedItemsList, ...inventoryItemsList];
  }, [equipment, equippedWeapons, equippedArmor, getModifiedItem]);

  const renderTableHeader = () => (
    <View style={styles.tableHeader}>
      <Text style={[styles.headerText, { flex: 0.7 }]}>ПРЕДМЕТ</Text>
      <Text style={[styles.headerText, { flex: 0.3, textAlign: 'center' }]}>ДЕЙСТВИЕ</Text>
    </View>
  );

  const renderItem = ({ item }) => {
    const itemWithType = {
      ...item,
      itemType: item.itemType || 'weapon'
    };
    const modifiedItem = getModifiedItem(itemWithType);
    const displayItem = modifiedItem || item;
    const itemName = displayItem.Name || displayItem.Название || displayItem.name || 'Неизвестный предмет';
    const isEquippable = item.itemType === 'weapon' || item.itemType === 'armor' || item.itemType === 'clothing';
    const isChem = item.itemType === 'chem';

    const handleActionPress = () => {
        if (item.isEquipped) {
            if (item.itemType === 'weapon') {
                handleUnequipWeapon(item, item.slot);
            } else {
                handleUnequipArmor(item);
            }
        } else {
            if (item.itemType === 'weapon') {
                handleEquipWeapon(item);
            } else {
                handleEquipArmor(item);
            }
        }
    };
    
    const price = parseFloat(displayItem.Cost !== undefined ? displayItem.Cost : displayItem.Цена !== undefined ? displayItem.Цена : displayItem.price) || 0;
    const weight = parseFloat(String(displayItem.Weight !== undefined ? displayItem.Weight : displayItem.Вес !== undefined ? displayItem.Вес : displayItem.weight).replace(',', '.')) || 0;

    return (
      <View style={styles.tableRow}>
        <View style={styles.mainRowContent}>
          <View style={styles.itemNameContainer}>
            <Text style={[styles.itemNameText, item.isEquipped && styles.equippedItemText]}>{itemName}</Text>
          </View>
        </View>
        <View style={styles.actionContainer}>
          {isEquippable && (
              <TouchableOpacity 
                  style={[styles.actionButton, item.isEquipped ? styles.unequipButton : {}]} 
                  onPress={handleActionPress}>
                  <Text style={styles.actionButtonText}>{item.isEquipped ? '↓ Снять' : '↑ Надеть'}</Text>
              </TouchableOpacity>
          )}

          {isChem && !item.isEquipped && (
              <TouchableOpacity 
                  style={[styles.actionButton, styles.applyButton]} 
                  onPress={() => handleApplyChem(item)}>
                  <Text style={styles.actionButtonText}>Применить</Text>
              </TouchableOpacity>
          )}
          {!item.isEquipped && (
              <TouchableOpacity style={[styles.actionButton, styles.sellButton]} onPress={() => handleSellItem(item)}>
                  <Text style={styles.actionButtonText}>Продать</Text>
              </TouchableOpacity>
          )}
        </View>
        <View style={styles.itemSubRow}>
          <Text style={styles.itemSubText}>Кол-во: {item.isEquipped ? 1 : item.quantity} шт.</Text>
          <Text style={styles.itemSubText}>Цена: {item.isEquipped ? price : (price * item.quantity)}</Text>
          <Text style={styles.itemSubText}>Вес: {item.isEquipped ? Number(weight.toFixed(3)) : Number((weight * item.quantity).toFixed(3))}</Text>
        </View>
      </View>
    );
  };

  const renderFooter = () => (
    <TouchableOpacity style={styles.addButtonRow} onPress={() => setAddItemModalVisible(true)}>
      <Text style={styles.addButtonText}>+</Text>
    </TouchableOpacity>
  );

  const totalWeight = useMemo(() => {
    let total = 0;
    if (equipment?.items) {
      total += equipment.items.reduce((acc, item) => {
        const itemWithType = {
          ...item,
          itemType: item.itemType || 'weapon'
        };
        const modifiedItem = getModifiedItem(itemWithType);
        const displayItem = modifiedItem || item;
        const weight = parseFloat(String(displayItem.Weight !== undefined ? displayItem.Weight : displayItem.Вес !== undefined ? displayItem.Вес : displayItem.weight).replace(',', '.')) || 0;
        return acc + (weight * item.quantity);
      }, 0);
    }
    equippedWeapons.forEach(weapon => {
      if (weapon) {
        const weaponWithType = {
          ...weapon,
          itemType: weapon.itemType || 'weapon'
        };
        const modifiedWeapon = getModifiedItem(weaponWithType);
        const displayWeapon = modifiedWeapon || weapon;
        const weight = parseFloat(String(displayWeapon.Weight !== undefined ? displayWeapon.Weight : displayWeapon.Вес !== undefined ? displayWeapon.Вес : displayWeapon.weight).replace(',', '.')) || 0;
        total += weight;
      }
    });
    Object.values(equippedArmor).forEach(slotData => {
      if (slotData.armor) {
        const weight = parseFloat(String(slotData.armor.Weight !== undefined ? slotData.armor.Weight : slotData.armor.Вес !== undefined ? slotData.armor.Вес : slotData.armor.weight).replace(',', '.')) || 0;
        total += weight;
      }
      if (slotData.clothing) {
        const weight = parseFloat(String(slotData.clothing.Weight !== undefined ? slotData.clothing.Weight : slotData.clothing.Вес !== undefined ? slotData.clothing.Вес : slotData.clothing.weight).replace(',', '.')) || 0;
        total += weight;
      }
    });
    return Number(total.toFixed(3));
  }, [equipment, equippedWeapons, equippedArmor, getModifiedItem]);
  
  const totalPrice = useMemo(() => {
    let total = 0;
    if (equipment?.items) {
      total += equipment.items.reduce((acc, item) => {
        const itemWithType = {
          ...item,
          itemType: item.itemType || 'weapon'
        };
        const modifiedItem = getModifiedItem(itemWithType);
        const displayItem = modifiedItem || item;
        const price = parseFloat(displayItem.Cost !== undefined ? displayItem.Cost : displayItem.Цена !== undefined ? displayItem.Цена : displayItem.price) || 0;
        return acc + (price * item.quantity);
      }, 0);
    }
    equippedWeapons.forEach(weapon => {
      if (weapon) {
        const weaponWithType = {
          ...weapon,
          itemType: weapon.itemType || 'weapon'
        };
        const modifiedWeapon = getModifiedItem(weaponWithType);
        const displayWeapon = modifiedWeapon || weapon;
        const price = parseFloat(displayWeapon.Cost !== undefined ? displayWeapon.Cost : displayWeapon.Цена !== undefined ? displayWeapon.Цена : displayWeapon.price) || 0;
        total += price;
      }
    });
    Object.values(equippedArmor).forEach(slotData => {
      if (slotData.armor) {
        const price = parseFloat(slotData.armor.Cost !== undefined ? slotData.armor.Cost : slotData.armor.Цена !== undefined ? slotData.armor.Цена : slotData.armor.price) || 0;
        total += price;
      }
      if (slotData.clothing) {
        const price = parseFloat(slotData.clothing.Cost !== undefined ? slotData.clothing.Cost : slotData.clothing.Цена !== undefined ? slotData.clothing.Цена : slotData.clothing.price) || 0;
        total += price;
      }
    });
    return total;
  }, [equipment, equippedWeapons, equippedArmor, getModifiedItem]);

  return (
    <ImageBackground
      source={require('../../../assets/bg.png')}
      style={styles.background}
      imageStyle={{ opacity: 0.3 }}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <CapsSection 
            caps={caps}
            onAdd={() => handleOpenCapsModal('add')}
            onSubtract={() => handleOpenCapsModal('subtract')}
          />
          <View style={styles.tableContainer}>
            {renderTableHeader()}
            <FlatList
              data={displayItems}
              renderItem={renderItem}
              keyExtractor={(item, index) => item.uniqueId || `${item.Name || item.Название || item.name}-${index}`}
              style={styles.list}
              ListEmptyComponent={<Text style={styles.emptyListText}>Инвентарь пуст</Text>}
              ListFooterComponent={renderFooter}
            />
          </View>
          <View style={styles.summaryContainer}>
            <Text style={styles.summaryText}>Общий вес: {totalWeight}</Text>
            <Text style={styles.summaryText}>Общая цена: {totalPrice}</Text>
          </View>
        </View>
        <AddWeaponModal
          visible={isAddWeaponModalVisible}
          onClose={() => setIsAddWeaponModalVisible(false)}
          weapons={[...allLightWeapons, ...allClothes.clothes.flatMap(category => category.items), ...allArmor.armor.flatMap(category => category.items), ...allChems]}
          onSelectWeapon={handleAddItem}
        />
        <CapsModal
          visible={isCapsModalVisible}
          onClose={() => setIsCapsModalVisible(false)}
          onSave={handleSaveCaps}
          operationType={capsOperationType}
        />
        <SellItemModal
            visible={isSellModalVisible}
            onClose={() => setIsSellModalVisible(false)}
            item={selectedItemForSale}
            onConfirmSale={handleConfirmSale}
        />
        <AddItemModal
          visible={isAddItemModalVisible}
          onClose={() => setAddItemModalVisible(false)}
          onSelectItem={handleAddItem}
        />
      </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  safeArea: { 
    flex: 1, 
    backgroundColor: 'transparent' 
  },
  background: { 
    flex: 1,
    width: '100%',
    height: '100%'
  },
  container: {
    flex: 1,
    padding: 16,
  },
  capsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 15,
    marginBottom: 16,
  },
  capsLabel: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  capsButton: {
    backgroundColor: '#333',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
  },
  capsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  capsValue: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
    minWidth: 50,
    textAlign: 'center',
  },
  tableContainer: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 8,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#000',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  list: {
    flex: 1,
  },
  tableRow: {
    flexDirection: 'column', 
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    backgroundColor: '#fff',
    borderStyle: 'dashed',
  },
  mainRowContent: { 
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8, 
  },
  itemNameContainer: { 
    flex: 0.7,
  },
  itemNameText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    flexWrap: 'wrap', 
  },
  equippedItemText: {
      fontStyle: 'italic',
      fontWeight: 'bold',
      color: '#005a9c',
  },
  itemSubRow: { 
    flexDirection: 'row',
  },
  itemSubText: {
    fontSize: 12,
    color: '#666',
    marginRight: 15, 
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  actionButton: {
    backgroundColor: '#007BFF',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 5,
    marginRight: 8,
    marginBottom: 4,
  },
  sellButton: {
    backgroundColor: '#DC3545',
  },
  applyButton: {
    backgroundColor: '#28a745',
  },
  unequipButton: {
      backgroundColor: '#ffc107',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  summaryContainer: {
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    marginTop: 10,
    borderRadius: 5,
  },
  summaryText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyListText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 18,
    color: '#000',
  },
  addButtonRow: {
    backgroundColor: 'rgba(0, 255, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    borderStyle: 'dashed',
  },
  addButtonText: {
    fontSize: 24,
    color: '#000',
    fontWeight: 'bold',
  }
});

export default InventoryScreen;