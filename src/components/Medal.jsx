import { useState } from "react";
import { Box, Table, Flex, Badge, Button, Text, Em, Tooltip, TextField } from "@radix-ui/themes";
import { MinusIcon, PlusIcon, Pencil1Icon, CheckIcon, Cross2Icon } from "@radix-ui/react-icons";
import { motion } from 'framer-motion';
import MedalSvg from "./MedalSvg";
import { tc } from "../Utils.js";

function Medal(props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  
  const medalCount = props.country[props.medal.name].page_value;
  const savedCount = props.country[props.medal.name].saved_value;
  const hasUnsavedChanges = medalCount !== savedCount;
  const isIncrease = medalCount > savedCount;
  const isDecrease = medalCount < savedCount;
  
  const medalTooltip = hasUnsavedChanges 
    ? `${tc(props.medal.name)} medals: ${medalCount} (was ${savedCount}) - Unsaved changes`
    : `${tc(props.medal.name)} medals: ${medalCount}`;

  // Determine text color based on change type
  const getTextColor = () => {
    if (isIncrease) return "green";
    if (isDecrease) return "red";
    return undefined;
  };

  // Start editing mode
  const startEditing = () => {
    setEditValue(medalCount.toString());
    setIsEditing(true);
  };

  // Cancel editing
  const cancelEditing = () => {
    setIsEditing(false);
    setEditValue("");
  };

  // Save edited value
  const saveEdit = () => {
    const newValue = parseInt(editValue, 10);
    if (!isNaN(newValue) && newValue >= 0) {
      const difference = newValue - medalCount;
      if (difference !== 0) {
        // Apply the difference by calling increment/decrement multiple times
        const operation = difference > 0 ? props.onIncrement : props.onDecrement;
        for (let i = 0; i < Math.abs(difference); i++) {
          operation(props.country.id, props.medal.name);
        }
      }
    }
    setIsEditing(false);
    setEditValue("");
  };

  // Handle key press in input
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  };

  return (
    <Table.Row>
      <Table.RowHeaderCell>
        <Flex align="center">
          <Tooltip content={`${tc(props.medal.name)} medal`}>
            <div>
              <MedalSvg color={props.medal.color} />
            </div>
          </Tooltip>
          <Box pl="2">
            <Tooltip content={medalTooltip}>
              <div>
                {hasUnsavedChanges ? (
                  <Text color={getTextColor()}>
                    <Em>{tc(props.medal.name)} Medals</Em>
                  </Text>
                ) : (
                  <Text>{tc(props.medal.name)} Medals</Text>
                )}
              </div>
            </Tooltip>
          </Box>
        </Flex>
      </Table.RowHeaderCell>
      <Table.Cell align="right" width="140px">
        {props.canPatch ? (
          <Flex align="center" justify="between" gap="1">
            {isEditing ? (
              // Edit mode
              <>
                <TextField.Root
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  type="number"
                  min="0"
                  size="1"
                  autoFocus
                  style={{ width: '60px' }}
                />
                <Tooltip content="Save">
                  <Button
                    variant="ghost"
                    size="1"
                    color="green"
                    onClick={saveEdit}
                    style={{cursor: 'pointer'}}
                  >
                    <CheckIcon />
                  </Button>
                </Tooltip>
                <Tooltip content="Cancel">
                  <Button
                    variant="ghost"
                    size="1"
                    color="red"
                    onClick={cancelEditing}
                    style={{cursor: 'pointer'}}
                  >
                    <Cross2Icon />
                  </Button>
                </Tooltip>
              </>
            ) : (
              // Display mode
              <>
                <Tooltip content="Decrease medal count">
                  <Button
                    variant="ghost"
                    size="1"
                    disabled={medalCount === 0}
                    onClick={() =>
                      medalCount > 0 &&
                      props.onDecrement(props.country.id, props.medal.name)
                    }
                    style={{cursor: medalCount === 0 ? 'not-allowed' : 'pointer'}}
                  >
                    <MinusIcon />
                  </Button>
                </Tooltip>
                
                <motion.div
                  key={medalCount}
                  initial={{ scale: 1.2 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  style={{ display: 'inline-block' }}
                >
                  <Tooltip content={`${medalTooltip} - Click to edit directly`}>
                    <div 
                      onClick={startEditing}
                      style={{ cursor: 'pointer', display: 'inline-block' }}
                    >
                      <Badge 
                        variant="outline" 
                        color={hasUnsavedChanges ? getTextColor() : undefined}
                      >
                        {medalCount}
                      </Badge>
                    </div>
                  </Tooltip>
                </motion.div>
                
                <Tooltip content="Increase medal count">
                  <Button 
                    variant="ghost"
                    size="1"
                    onClick={() =>
                      props.onIncrement(props.country.id, props.medal.name)
                    }
                    style={{cursor: 'pointer'}}
                  >
                    <PlusIcon />
                  </Button>
                </Tooltip>
              </>
            )}
          </Flex>
        ) : (
          <Flex align="center" justify="center">
            <Tooltip content={medalTooltip}>
              <div>
                <Badge variant="outline">
                  {medalCount}
                </Badge>
              </div>
            </Tooltip>
          </Flex>
        )}
      </Table.Cell>
    </Table.Row>
  );
}

export default Medal;