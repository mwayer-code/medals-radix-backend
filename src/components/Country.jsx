import { useState } from "react";
import Medal from "./Medal";
import { 
  Box, 
  Table, 
  Flex, 
  Badge, 
  Button, 
  Tooltip, 
  DropdownMenu,
  TextField,
  Text,
  Checkbox,
  Progress,
  Card
} from "@radix-ui/themes";
import { 
  TrashIcon, 
  CheckIcon, 
  ResetIcon, 
  DotsVerticalIcon,
  CopyIcon,
  StarIcon
} from "@radix-ui/react-icons";
import { tc } from "../Utils.js";
import { motion, AnimatePresence } from 'framer-motion';

function Country(props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(props.country.name);

  function getMedalsTotal() {
    let sum = 0;
    props.medals.forEach((medal) => {
      sum += props.country[medal.name].page_value;
    });
    return sum;
  }
  
  function renderSaveButton() {
    let unsaved = false;
    props.medals.forEach((medal) => {
      if (
        props.country[medal.name].page_value !==
        props.country[medal.name].saved_value
      ) {
        unsaved = true;
      }
    });
    return unsaved;
  }

  const handleNameEdit = () => {
    if (isEditing && editedName !== props.country.name) {
      props.onUpdateName?.(props.country.id, editedName);
    }
    setIsEditing(!isEditing);
  };

  const handleSelectionChange = (checked) => {
    props.onSelectionChange?.(props.country.id, checked);
  };

  const totalMedals = getMedalsTotal();
  const hasUnsavedChanges = renderSaveButton();

  const isFavorite = props.favoriteCountries?.includes(props.country.id);
  
  const isSelected = props.selectedCountries?.includes(props.country.id) || false;

  return (
    <Card className={`country-card ${isSelected ? 'selected' : ''}`}>
      {/* Save/Reset Floating Buttons - Show when there are unsaved changes */}
      <AnimatePresence>
        {hasUnsavedChanges && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              zIndex: 20,
              display: 'flex',
              gap: '4px',
              backgroundColor: 'var(--color-panel-solid)',
              padding: '4px',
              borderRadius: '6px',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
            }}
          >
            <Tooltip content="Save changes">
              <Button 
                variant="soft" 
                color="green" 
                size="1"
                onClick={() => props.onSave(props.country.id)}
                style={{ cursor: 'pointer' }}
              >
                <CheckIcon />
              </Button>
            </Tooltip>
            <Tooltip content="Discard changes">
              <Button 
                variant="soft" 
                color="red" 
                size="1"
                onClick={() => props.onReset(props.country.id)}
                style={{ cursor: 'pointer' }}
              >
                <ResetIcon />
              </Button>
            </Tooltip>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Medal Distribution */}
      <AnimatePresence>
        {props.showDistribution && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Box mb="4">
              <Text size="2" weight="medium" mb="2">Medal Distribution</Text>
              <Flex direction="column" gap="2">
                {props.medals.map(medal => {
                  const medalCount = props.country[medal.name].page_value;
                  const percentage = totalMedals > 0 ? (medalCount / totalMedals) * 100 : 0;
                  const isZero = medalCount === 0;
                  
                  return (
                    <Box key={medal.id} className="progress-container">
                      <Flex justify="between" mb="1">
                        <Text size="1" color="gray">{tc(medal.name)}</Text>
                        <Text size="1" weight="bold" color={isZero ? "red" : undefined}>
                          {medalCount} {percentage > 0 ? `(${percentage.toFixed(1)}%)` : '(0%)'}
                        </Text>
                      </Flex>
                      <Box 
                        style={{
                          width: '100%',
                          height: '8px',
                          backgroundColor: isZero ? 'var(--red-4)' : 'var(--gray-4)',
                          borderRadius: '4px',
                          overflow: 'hidden'
                        }}
                      >
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          transition={{ duration: 0.5, ease: "easeOut" }}
                          className="progress-bar"
                          style={{
                            height: '100%',
                            backgroundColor: isZero ? 'var(--red-9)' : medal.color,
                            borderRadius: '4px'
                          }}
                        />
                      </Box>
                    </Box>
                  );
                })}
              </Flex>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>

      <Table.Root variant="surface">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell colSpan="2">
              <Flex justify="between" align="center">
                <Flex align="center" gap="2" style={{ flex: 1, minWidth: 0 }}>
                  {/* Comparison Mode Checkbox */}
                  <Tooltip content={isSelected ? "Remove from comparison" : "Select for comparison"}>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={handleSelectionChange}
                      aria-label="Select country for comparison"
                      style={{cursor: 'pointer', borderRadius: '4px', border: isSelected ? '2px solid var(--blue-9)' : '1px solid var(--gray-7)', padding: '2px', height: '20px', width: '20px', flexShrink: 0 }}
                    />
                  </Tooltip>
                  
                  {/* Favorite Star Indicator */}
                  <Tooltip content={isFavorite ? "Favorited" : "Not favorited"}>
                    <StarIcon 
                      className={`favorite-star ${isFavorite ? 'active favorite-indicator' : ''}`}
                      style={{ 
                        color: isFavorite ? 'gold' : 'var(--gray-8)',
                        cursor: 'pointer',
                        flexShrink: 0
                      }}
                      onClick={() => props.onFavorite?.(props.country.id)}
                    />
                  </Tooltip>
                  
                  {/* Inline edit for Country Name */}
                  {isEditing ? (
                    <TextField.Root
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleNameEdit();
                        if (e.key === 'Escape') {
                          setEditedName(props.country.name);
                          setIsEditing(false);
                        }
                      }}
                      onBlur={handleNameEdit}
                      size="2"
                      autoFocus
                      style={{ width: '150px', flexShrink: 0 }}
                    />
                  ) : (
                    <Tooltip content={`${props.country.name} - Total: ${totalMedals} medals. Click to edit name.`}>
                      <Text 
                        onClick={props.canPatch ? () => setIsEditing(true) : undefined}
                        style={{ 
                          cursor: props.canPatch ? 'pointer' : 'default',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          minWidth: 0
                        }}
                      >
                        {props.country.name}
                      </Text>
                    </Tooltip>
                  )}
                  
                  <Badge 
                    variant={isSelected ? "solid" : "outline"} 
                    color={isSelected ? "blue" : undefined}
                    className="badge-animate"
                    style={{ flexShrink: 0 }}
                  >
                    {totalMedals}
                  </Badge>
                </Flex>

                {/* Actions Dropdown */}
                <Flex align="center" gap="2" style={{ flexShrink: 0, marginLeft: '8px' }}>
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger>
                      <Button variant="ghost" size="1" style={{ cursor: 'pointer' }}>
                        <DotsVerticalIcon />
                      </Button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content>
                      <DropdownMenu.Item onClick={() => props.onFavorite?.(props.country.id)}>
                        <StarIcon /> {isFavorite ? 'Remove from' : 'Add to'} Favorites
                      </DropdownMenu.Item>
                      <DropdownMenu.Item onClick={() => navigator.clipboard.writeText(props.country.name)}>
                        <CopyIcon /> Copy Name
                      </DropdownMenu.Item>
                      <DropdownMenu.Item onClick={() => handleSelectionChange(!isSelected)}>
                        <CheckIcon /> {isSelected ? 'Remove from' : 'Add to'} Comparison
                      </DropdownMenu.Item>
                      
                      {props.canDelete && (
                        <>
                          <DropdownMenu.Separator />
                          <DropdownMenu.Item color="red" onClick={() => props.onDelete(props.country.id)}>
                            <TrashIcon /> Delete Country
                          </DropdownMenu.Item>
                        </>
                      )}
                    </DropdownMenu.Content>
                  </DropdownMenu.Root>
                </Flex>
              </Flex>
            </Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {props.medals
            .sort((a, b) => a.rank - b.rank)
            .map((medal) => (
              <Medal
                key={medal.id}
                medal={medal}
                country={props.country}
                canPatch={props.canPatch}
                onIncrement={props.onIncrement}
                onDecrement={props.onDecrement}
                onSetMedalCount={props.onSetMedalCount}
              />
            ))}
        </Table.Body>
      </Table.Root>
    </Card>
  );
}

export default Country;