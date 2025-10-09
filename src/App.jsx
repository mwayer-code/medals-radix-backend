import { useEffect, useState, useRef } from "react";
import Country from "./components/Country";
import Login from "./components/Login";
import Logout from "./components/Logout";
import ToastContainer from "./components/ToastContainer";
import {
  Theme,
  Button,
  Flex,
  Heading,
  Badge,
  Container,
  Grid,
  TextField,
  Select,
  Box,
  Text,
  IconButton,
  AlertDialog,
} from "@radix-ui/themes";
import { SunIcon, MoonIcon, MagnifyingGlassIcon, StarIcon, BarChartIcon, Cross2Icon } from "@radix-ui/react-icons";
import "@radix-ui/themes/styles.css";
import "./App.css";
import NewCountry from "./components/NewCountry";
import axios from "axios";
import { getUser } from "./Utils.js";
import { HubConnectionBuilder } from "@microsoft/signalr";
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from './hooks/useToast.jsx';

function App() {
  const { addToast } = useToast();
  
  const [appearance, setAppearance] = useState("dark");
  const apiEndpoint = "https://olympic-medals-daezewgjb4dxg6f9.centralus-01.azurewebsites.net/Api/country";
  const hubEndpoint = "https://olympic-medals-daezewgjb4dxg6f9.centralus-01.azurewebsites.net/medalsHub";
  const userEndpoint = "https://aws-roles-bwg4frfmbdd4h0he.centralus-01.azurewebsites.net/api/user/login";
  const [connection, setConnection] = useState(null);
  const [countries, setCountries] = useState([]);
  const [user, setUser] = useState({
    name: null,
    authenticated: false,
    canPost: false,
    canPatch: false,
    canDelete: false,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [selectedCountries, setSelectedCountries] = useState([]);
  
  const [favoriteCountries, setFavoriteCountries] = useState(() => {
    const saved = localStorage.getItem("favoriteCountries");
    return saved ? JSON.parse(saved) : [];
  });
  
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showDistribution, setShowDistribution] = useState(true);
  
  // Add state for session expired dialog
  const [showSessionExpiredDialog, setShowSessionExpiredDialog] = useState(false);
  
  const medals = useRef([
    { id: 1, name: "gold", color: "#FFD700" },
    { id: 2, name: "silver", color: "#C0C0C0" },
    { id: 3, name: "bronze", color: "#CD7F32" },
  ]);
  const latestCountries = useRef(null);
  latestCountries.current = countries;
  
  const hasLoadedCountries = useRef(false);

  const filteredCountries = countries
  .filter(country => {
    const matchesSearch = country.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFavorites = !showFavoritesOnly || favoriteCountries.includes(country.id);
    const matchesComparison = selectedCountries.length < 2 || selectedCountries.includes(country.id);
    
    return matchesSearch && matchesFavorites && matchesComparison;
  })
  .sort((a, b) => {
    if (sortBy === "total") {
      const aTotal = medals.current.reduce((sum, medal) => sum + a[medal.name].page_value, 0);
      const bTotal = medals.current.reduce((sum, medal) => sum + b[medal.name].page_value, 0);
      return bTotal - aTotal;
    }
    return a.name.localeCompare(b.name);
  });

  // Helper function to handle unauthorized/forbidden errors
  function handleAuthError() {
    if (user.authenticated) {
      setShowSessionExpiredDialog(true);
    } else {
      addToast("Please log in to perform this action", 'error');
    }
  }

  // Helper function to handle session expiry
  function handleSessionExpiry() {
    localStorage.removeItem("token");
    setUser({
      name: null,
      authenticated: false,
      canPost: false,
      canPatch: false,
      canDelete: false,
    });
    setShowSessionExpiredDialog(false);
    addToast("Logged out. Please log in again.", 'info');
  }

  useEffect(() => {
    // Prevent running twice in StrictMode
    if (hasLoadedCountries.current) return;
    hasLoadedCountries.current = true;

    async function fetchCountries() {
      const { data: fetchedCountries } = await axios.get(apiEndpoint);
      let newCountries = [];
      fetchedCountries.forEach((country) => {
        let newCountry = {
          id: country.id,
          name: country.name,
        };
        medals.current.forEach((medal) => {
          const count = country[medal.name];
          newCountry[medal.name] = { page_value: count, saved_value: count };
        });
        newCountries.push(newCountry);
      });
      setCountries(newCountries);
      addToast(`Loaded ${newCountries.length} countries`, 'success');
    }
    fetchCountries();

    const encoded = localStorage.getItem("token");
    encoded && setUser(getUser(encoded));

    const newConnection = new HubConnectionBuilder()
      .withUrl(hubEndpoint)
      .withAutomaticReconnect()
      .build();

    setConnection(newConnection);
  }, [addToast]);

  useEffect(() => {
    if (connection) {
      connection
        .start()
        .then(() => {
          addToast("Connected to live updates", 'success');

          connection.on("ReceiveAddMessage", (country) => {
            addToast(`${country.name} added`, 'info');

            let newCountry = {
              id: country.id,
              name: country.name,
            };
            medals.current.forEach((medal) => {
              const count = country[medal.name];
              newCountry[medal.name] = {
                page_value: count,
                saved_value: count,
              };
            });
            let mutableCountries = [...latestCountries.current];
            mutableCountries = mutableCountries.concat(newCountry);
            setCountries(mutableCountries);
          });

          connection.on("ReceiveDeleteMessage", (id) => {
            const country = latestCountries.current.find(c => c.id === id);
            addToast(`${country?.name || 'Country'} deleted`, 'info');

            let mutableCountries = [...latestCountries.current];
            mutableCountries = mutableCountries.filter((c) => c.id !== id);
            setCountries(mutableCountries);
          });

          connection.on("ReceivePatchMessage", (country) => {
            addToast(`${country.name} updated`, 'info');

            let updatedCountry = {
              id: country.id,
              name: country.name,
            };
            medals.current.forEach((medal) => {
              const count = country[medal.name];
              updatedCountry[medal.name] = {
                page_value: count,
                saved_value: count,
              };
            });
            let mutableCountries = [...latestCountries.current];
            const idx = mutableCountries.findIndex((c) => c.id === country.id);
            mutableCountries[idx] = updatedCountry;

            setCountries(mutableCountries);
          });
        })
        .catch((e) => {
          addToast("Connection failed", 'error');
          console.error("Connection failed: ", e);
        });
    }
  }, [connection, addToast]);

  function toggleAppearance() {
    setAppearance(appearance === "light" ? "dark" : "light");
  }
  
  async function handleAdd(name) {
    try {
      await axios.post(
        apiEndpoint,
        { name: name },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      addToast(`${name} will be added`, 'success');
    } catch (ex) {
      if (ex.response && (ex.response.status === 401 || ex.response.status === 403)) {
        handleAuthError();
      } else if (ex.response) {
        addToast("Failed to add country", 'error');
        console.log(ex.response);
      } else {
        addToast("Request failed", 'error');
      }
    }
  }
  
  async function handleDelete(countryId) {
    const country = countries.find(c => c.id === countryId);
    const originalCountries = countries;
    setCountries(countries.filter((c) => c.id !== countryId));
    
    try {
      await axios.delete(`${apiEndpoint}/${countryId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      addToast(`${country?.name} will be deleted`, 'success');
    } catch (ex) {
      if (ex.response && ex.response.status === 404) {
        addToast("Country already deleted", 'info');
      } else {
        setCountries(originalCountries);
        if (ex.response && (ex.response.status === 401 || ex.response.status === 403)) {
          handleAuthError();
        } else if (ex.response) {
          addToast("Failed to delete country", 'error');
          console.log(ex.response);
        } else {
          addToast("Request failed", 'error');
        }
      }
    }
  }
  
  function handleIncrement(countryId, medalName) {
    handleUpdate(countryId, medalName, 1);
  }
  
  function handleDecrement(countryId, medalName) {
    handleUpdate(countryId, medalName, -1);
  }
  
  function handleUpdate(countryId, medalName, factor) {
    const idx = countries.findIndex((c) => c.id === countryId);
    const mutableCountries = [...countries];
    mutableCountries[idx][medalName].page_value += 1 * factor;
    setCountries(mutableCountries);
  }
  
  function handleSetMedalCount(countryId, medalName, newValue) {
    const idx = countries.findIndex((c) => c.id === countryId);
    const mutableCountries = [...countries];
    mutableCountries[idx][medalName].page_value = newValue;
    setCountries(mutableCountries);
  }

  async function handleSave(countryId) {
    const originalCountries = countries;

    const idx = countries.findIndex((c) => c.id === countryId);
    const mutableCountries = [...countries];
    const country = mutableCountries[idx];
    let jsonPatch = [];
    medals.current.forEach((medal) => {
      if (country[medal.name].page_value !== country[medal.name].saved_value) {
        jsonPatch.push({
          op: "replace",
          path: medal.name,
          value: country[medal.name].page_value,
        });
        country[medal.name].saved_value = country[medal.name].page_value;
      }
    });
    
    setCountries(mutableCountries);

    try {
      await axios.patch(`${apiEndpoint}/${countryId}`, jsonPatch, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      addToast(`${country.name} saved successfully`, 'success');
    } catch (ex) {
      if (ex.response && ex.response.status === 404) {
        addToast("Country no longer exists", 'error');
      } else if (ex.response && (ex.response.status === 401 || ex.response.status === 403)) {
        handleAuthError();
        setCountries(originalCountries);
      } else {
        addToast("Failed to save changes", 'error');
        setCountries(originalCountries);
      }
    }
  }
  
  function handleReset(countryId) {
    const idx = countries.findIndex((c) => c.id === countryId);
    const mutableCountries = [...countries];
    const country = mutableCountries[idx];
    medals.current.forEach((medal) => {
      country[medal.name].page_value = country[medal.name].saved_value;
    });
    setCountries(mutableCountries);
    addToast(`${country.name} changes discarded`, 'info');
  }
  
  async function handleLogin(username, password) {
    try {
      const resp = await axios.post(userEndpoint, {
        username: username,
        password: password,
      });
      const encoded = resp.data.token;
      localStorage.setItem("token", encoded);
      setUser(getUser(encoded));
      addToast(`Welcome, ${username}!`, 'success');
    } catch (ex) {
      if (ex.response && (ex.response.status === 401 || ex.response.status === 400)) {
        addToast("Login failed - check credentials", 'error');
      } else if (ex.response) {
        addToast("Login request failed", 'error');
        console.log(ex.response);
      } else {
        addToast("Request failed", 'error');
      }
    }
  }
  
  function handleLogout() {
    localStorage.removeItem("token");
    setUser({
      name: null,
      authenticated: false,
      canPost: false,
      canPatch: false,
      canDelete: false,
    });
    addToast("Logged out successfully", 'info');
  }
  
  function getAllMedalsTotal() {
    let sum = 0;
    medals.current.forEach((medal) => {
      sum += countries.reduce((a, b) => a + b[medal.name].page_value, 0);
    });
    return sum;
  }

  async function handleUpdateName(id, newName) {
    const originalCountries = countries;
    
    try {
      const jsonPatch = [
        {
          op: "replace",
          path: "name",
          value: newName
        }
      ];
      
      await axios.patch(`${apiEndpoint}/${id}`, jsonPatch, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      addToast(`Country renamed to ${newName}`, 'success');
    } catch (ex) {
      if (ex.response && ex.response.status === 404) {
        addToast("Country no longer exists", 'error');
      } else if (ex.response && (ex.response.status === 401 || ex.response.status === 403)) {
        handleAuthError();
      } else {
        addToast("Failed to update country name", 'error');
        console.error("Error updating country name:", ex);
        setCountries(originalCountries);
      }
    }
  }

  function handleSelectionChange(id, isSelected) {
    setSelectedCountries(prev => {
      if (isSelected) {
        return [...prev, id];
      } else {
        return prev.filter(countryId => countryId !== id);
      }
    });
  }

  function handleFavorite(id) {
    setFavoriteCountries(prev => {
      const newFavorites = prev.includes(id)
        ? prev.filter(countryId => countryId !== id)
        : [...prev, id];
      
      localStorage.setItem("favoriteCountries", JSON.stringify(newFavorites));
      
      return newFavorites;
    });
  }

  function getEmptyStateMessage() {
    if (showFavoritesOnly && favoriteCountries.length === 0) {
      return {
        title: "No favorites yet",
        message: "Click the star icon on any country card to add it to your favorites!",
        showButton: true
      };
    }
    
    if (searchTerm && showFavoritesOnly) {
      return {
        title: "No countries found",
        message: `No favorite countries match "${searchTerm}"`,
        showButton: false
      };
    }
    
    if (searchTerm) {
      return {
        title: "No countries found",
        message: `No countries match "${searchTerm}"`,
        showButton: false
      };
    }
    
    if (showFavoritesOnly) {
      return {
        title: "No countries found",
        message: "No favorite countries found",
        showButton: false
      };
    }
    
    return {
      title: "No countries found",
      message: "Start by adding a new country",
      showButton: false
    };
  }

  return (
    <Theme appearance={appearance}>
      {/* Session Expired Dialog */}
      <AlertDialog.Root open={showSessionExpiredDialog} onOpenChange={setShowSessionExpiredDialog}>
        <AlertDialog.Content maxWidth="450px">
          <AlertDialog.Title>Session Expired</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Your login session has expired. Please log out and sign in again to continue making changes.
          </AlertDialog.Description>

          <Flex gap="3" mt="4" justify="end">
            <AlertDialog.Cancel>
              <Button variant="soft" color="gray">
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button variant="solid" color="red" onClick={handleSessionExpiry}>
                Log Out
              </Button>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>

      <Button
        onClick={toggleAppearance}
        style={{ position: "fixed", bottom: 20, right: 20, zIndex: 100 }}
        variant="ghost"
        className="no-print"
      >
        {appearance === "dark" ? <MoonIcon /> : <SunIcon />}
      </Button>
      {user.authenticated ? (
        <Logout onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
      <Flex p="2" pl="4" className="fixedHeader no-print" justify="between">
        <Heading size="6">
          Olympic Medals
          <Badge variant="outline" ml="2">
            <Heading size="6">{getAllMedalsTotal()}</Heading>
          </Badge>
        </Heading>
        {user.canPost && <NewCountry onAdd={handleAdd} />}
      </Flex>
      
      <Box p="4" className="no-print">
        <Flex gap="3" align="center" wrap="wrap" className="search-container">
          <Box style={{ position: 'relative', flex: '1', minWidth: '200px' }}>
            <TextField.Root
              placeholder="Search countries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            >
              <TextField.Slot>
                <MagnifyingGlassIcon height="16" width="16" />
              </TextField.Slot>
              {searchTerm && (
                <TextField.Slot>
                  <IconButton
                    size="1"
                    variant="ghost"
                    onClick={() => setSearchTerm("")}
                    style={{ cursor: 'pointer' }}
                  >
                    <Cross2Icon height="14" width="14" />
                  </IconButton>
                </TextField.Slot>
              )}
            </TextField.Root>
          </Box>
          
          <Select.Root value={sortBy} onValueChange={setSortBy}>
            <Select.Trigger placeholder="Sort by..." style={{cursor: 'pointer'}} />
            <Select.Content>
              <Select.Item value="name">Name</Select.Item>
              <Select.Item value="total">Total Medals</Select.Item>
            </Select.Content>
          </Select.Root>
          
          <Button 
            variant={showFavoritesOnly ? "solid" : "soft"}
            color={showFavoritesOnly ? "gold" : "gray"}
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            style={{cursor: 'pointer'}}
          >
            <StarIcon />
            {showFavoritesOnly ? "Show All" : "Favorites Only"}
          </Button>
          
          <Button 
            variant={showDistribution ? "solid" : "soft"}
            color={showDistribution ? "blue" : "gray"}
            onClick={() => setShowDistribution(!showDistribution)}
            style={{cursor: 'pointer'}}
          >
            <BarChartIcon />
            {showDistribution ? "Hide Stats" : "Show Stats"}
          </Button>
          
          <Badge variant="soft" color="blue" className="badge-animate">
            {filteredCountries.length} countries
          </Badge>
          
          {favoriteCountries.length > 0 && (
            <Badge variant="soft" color="gold" className="badge-animate">
              <StarIcon /> {favoriteCountries.length} favorites
            </Badge>
          )}
        </Flex>
      </Box>

      <AnimatePresence>
        {selectedCountries.length >= 2 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="comparison-panel no-print"
            style={{ padding: '16px' }}
          >
            <Flex justify="between" align="center">
              <Text size="2" weight="medium">
                Comparing {selectedCountries.length} countries
              </Text>
              <Button 
                variant="ghost" 
                onClick={() => setSelectedCountries([])}
              >
                Clear Selection
              </Button>
            </Flex>
          </motion.div>
        )}
      </AnimatePresence>

      <Container className="bg"></Container>
      <Grid pt="2" gap="2" className="grid-container">
        {filteredCountries.length === 0 ? (
          <Box className="empty-state">
            <div className="empty-state-icon">🏅</div>
            <Text size="4" weight="medium" mb="3" className="empty-state-title">
              {getEmptyStateMessage().title}
            </Text>
            <Text size="2" color="gray" mb="3" className="empty-state-message">
              {getEmptyStateMessage().message}
            </Text>
            {getEmptyStateMessage().showButton && (
              <Button 
                variant="soft" 
                onClick={() => setShowFavoritesOnly(false)}
                className="empty-state-button"
              >
                Show All Countries
              </Button>
            )}
          </Box>
        ) : (
          filteredCountries.map((country) => (
            <Country
              key={country.id}
              country={country}
              medals={medals.current}
              canDelete={user.canDelete}
              canPatch={user.canPatch}
              onDelete={handleDelete}
              onSave={handleSave}
              onReset={handleReset}
              onIncrement={handleIncrement}
              onDecrement={handleDecrement}
              onSetMedalCount={handleSetMedalCount}
              onUpdateName={handleUpdateName}
              onSelectionChange={handleSelectionChange}
              onFavorite={handleFavorite}
              favoriteCountries={favoriteCountries}
              selectedCountries={selectedCountries}
              showDistribution={showDistribution}
            />
          ))
        )}
      </Grid>

      <ToastContainer />
    </Theme>
  );
}

export default App;