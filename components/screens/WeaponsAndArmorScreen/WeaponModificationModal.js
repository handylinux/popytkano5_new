import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet,
  Alert 
} from 'react-native';
import { 
  getAvailableModificationsForWeapon,
  groupModificationsBySlot,
  applyMultipleModifications,
  getModificationDataById,
  isModificationCompatible,
  getConflictingModifications
} from './weaponModificationUtils';

// Компонент для сворачиваемой секции
const CollapsibleSection = ({ title, children, isExpanded, onToggle }) => {
  return (
    <View style={styles.collapsibleSection}>
      <TouchableOpacity onPress={onToggle} style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.expandIcon}>{isExpanded ? '▼' : '▶'}</Text>
      </TouchableOpacity>
      {isExpanded && (
        <View style={styles.sectionContent}>
          {children}
        </View>
      )}
    </View>
  );
};

const WeaponModificationModal = ({ 
  visible, 
  onClose, 
  weapon, 
  onApplyModification,
  inventory,
  setInventory 
}) => {
  const [expandedSections, setExpandedSections] = useState({});
  const [selectedModifications, setSelectedModifications] = useState({});
  const [previewWeapon, setPreviewWeapon] = useState(null);

  // Инициализация при открытии модального окна
  useEffect(() => {
    if (visible && weapon) {
      // Устанавливаем уже примененные модификации
      const appliedMods = {};
      if (weapon.appliedModIds) {
        weapon.appliedModIds.forEach(modId => {
          const mod = getModificationDataById(modId);
          if (mod) {
            appliedMods[mod.Slot] = modId;
          }
        });
      }
      setSelectedModifications(appliedMods);
      
      // Создаем превью
      updatePreview(weapon, appliedMods);
    }
  }, [visible, weapon]);

  // Обновление превью оружия
  const updatePreview = (baseWeapon, modIds) => {
    const modIdArray = Object.values(modIds);
    if (modIdArray.length > 0) {
      const modified = applyMultipleModifications(baseWeapon, modIdArray);
      setPreviewWeapon(modified);
    } else {
      setPreviewWeapon(baseWeapon);
    }
  };

  // Переключение секции
  const toggleSection = (sectionName) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionName]: !prev[sectionName]
    }));
  };

  // Выбор модификации
  const selectModification = (modId, slot) => {
    const newSelectedMods = { ...selectedModifications };
    
    if (newSelectedMods[slot] === modId) {
      // Снимаем модификацию
      delete newSelectedMods[slot];
    } else {
      // Устанавливаем новую модификацию
      newSelectedMods[slot] = modId;
    }
    
    setSelectedModifications(newSelectedMods);
    updatePreview(weapon, newSelectedMods);
  };

  // Применение модификаций
  const applyModifications = () => {
    if (!previewWeapon) return;
    
    // Создаем модифицированное оружие
    const modifiedWeapon = {
      ...previewWeapon,
      appliedModIds: Object.values(selectedModifications)
    };
    
    onApplyModification(modifiedWeapon);
    onClose();
  };

  // Сброс модификаций
  const resetModifications = () => {
    setSelectedModifications({});
    setPreviewWeapon(weapon);
  };

  if (!weapon) return null;

  // Получаем доступные модификации для оружия
  const availableMods = getAvailableModificationsForWeapon(weapon.id);
  const groupedMods = groupModificationsBySlot(availableMods);

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Модификация: {weapon.Name}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Превью оружия */}
            {previewWeapon && (
              <View style={styles.previewSection}>
                <Text style={styles.previewTitle}>Превью:</Text>
                <Text style={styles.previewWeaponName}>{previewWeapon.Name}</Text>
                <View style={styles.previewStats}>
                  <Text style={styles.previewStat}>Урон: {previewWeapon['Damage Rating']}</Text>
                  <Text style={styles.previewStat}>Скорострельность: {previewWeapon['Rate of Fire']}</Text>
                  <Text style={styles.previewStat}>Дальность: {previewWeapon.Range}</Text>
                  <Text style={styles.previewStat}>Вес: {previewWeapon.Weight}</Text>
                  {previewWeapon['Damage Effects'] && (
                    <Text style={styles.previewStat}>Эффекты: {previewWeapon['Damage Effects']}</Text>
                  )}
                  {previewWeapon.Qualities && (
                    <Text style={styles.previewStat}>Качества: {previewWeapon.Qualities}</Text>
                  )}
                </View>
              </View>
            )}

            {/* Секции модификаций */}
            {Object.entries(groupedMods).map(([slot, mods]) => (
              <CollapsibleSection
                key={slot}
                title={slot}
                isExpanded={expandedSections[slot]}
                onToggle={() => toggleSection(slot)}
              >
                {mods.map(mod => {
                  const isSelected = selectedModifications[slot] === mod.id;
                  const isCompatible = isModificationCompatible(weapon.id, mod.id);
                  
                  return (
                    <TouchableOpacity
                      key={mod.id}
                      style={[
                        styles.modificationItem,
                        isSelected && styles.selectedModification,
                        !isCompatible && styles.incompatibleModification
                      ]}
                      onPress={() => isCompatible && selectModification(mod.id, slot)}
                      disabled={!isCompatible}
                    >
                      <View style={styles.modificationHeader}>
                        <Text style={[
                          styles.modificationName,
                          isSelected && styles.selectedModificationText,
                          !isCompatible && styles.incompatibleModificationText
                        ]}>
                          {mod.Name}
                        </Text>
                        {mod.Prefix && (
                          <Text style={styles.modificationPrefix}>({mod.Prefix})</Text>
                        )}
                      </View>
                      
                      {mod.EffectDescription && (
                        <Text style={styles.modificationEffect}>{mod.EffectDescription}</Text>
                      )}
                      
                      <View style={styles.modificationDetails}>
                        <Text style={styles.modificationDetail}>Сложность: {mod.Complexity}</Text>
                        <Text style={styles.modificationDetail}>Цена: {mod.Cost}</Text>
                        {mod.Weight && (
                          <Text style={styles.modificationDetail}>Вес: {mod.Weight > 0 ? '+' : ''}{mod.Weight}</Text>
                        )}
                      </View>
                      
                      {mod['Perk 1'] && (
                        <Text style={styles.modificationPerk}>Требует: {mod['Perk 1']}</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </CollapsibleSection>
            ))}
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity onPress={resetModifications} style={styles.resetButton}>
              <Text style={styles.resetButtonText}>Сбросить</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={applyModifications} style={styles.applyButton}>
              <Text style={styles.applyButtonText}>Применить</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ffd700',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#444',
  },
  modalTitle: {
    color: '#ffd700',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    color: '#ffd700',
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 15,
  },
  previewSection: {
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#555',
  },
  previewTitle: {
    color: '#ffd700',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  previewWeaponName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  previewStats: {
    flexDirection: 'column',
  },
  previewStat: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 3,
  },
  collapsibleSection: {
    marginBottom: 10,
    backgroundColor: '#333',
    borderRadius: 8,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#444',
  },
  sectionTitle: {
    color: '#ffd700',
    fontSize: 16,
    fontWeight: 'bold',
  },
  expandIcon: {
    color: '#ffd700',
    fontSize: 14,
  },
  sectionContent: {
    padding: 10,
  },
  modificationItem: {
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#2a2a2a',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#555',
  },
  selectedModification: {
    borderColor: '#ffd700',
    backgroundColor: '#3a3a1a',
  },
  incompatibleModification: {
    opacity: 0.5,
    borderColor: '#666',
  },
  modificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  modificationName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  selectedModificationText: {
    color: '#ffd700',
  },
  incompatibleModificationText: {
    color: '#999',
  },
  modificationPrefix: {
    color: '#ccc',
    fontSize: 14,
    marginLeft: 8,
    fontStyle: 'italic',
  },
  modificationEffect: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 8,
  },
  modificationDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 5,
  },
  modificationDetail: {
    color: '#aaa',
    fontSize: 12,
    marginRight: 15,
  },
  modificationPerk: {
    color: '#ff6b6b',
    fontSize: 12,
    fontStyle: 'italic',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#444',
  },
  resetButton: {
    flex: 1,
    backgroundColor: '#666',
    padding: 12,
    borderRadius: 6,
    marginRight: 10,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  applyButton: {
    flex: 1,
    backgroundColor: '#ffd700',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default WeaponModificationModal;