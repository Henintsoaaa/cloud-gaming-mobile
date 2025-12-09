/**
 * ROM List Screen
 * Displays available ROMs for selection
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { getAllRoms, Rom, getServerUrl, ApiError } from "../api";

interface RomListScreenProps {
  onSelectRom: (rom: Rom) => void;
}

export const RomListScreen: React.FC<RomListScreenProps> = ({
  onSelectRom,
}) => {
  const [roms, setRoms] = useState<Rom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRoms = useCallback(async () => {
    try {
      setError(null);
      const data = await getAllRoms();
      setRoms(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load ROMs");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRoms();
  }, [fetchRoms]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRoms();
  }, [fetchRoms]);

  const renderRomItem = ({ item }: { item: Rom }) => {
    const imageUrl = item.imagePath
      ? `${getServerUrl()}/${item.imagePath}`
      : null;

    return (
      <TouchableOpacity
        style={styles.romCard}
        onPress={() => onSelectRom(item)}
        activeOpacity={0.7}
      >
        <View style={styles.romImageContainer}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.romImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.romImagePlaceholder}>
              <Text style={styles.placeholderText}>🎮</Text>
            </View>
          )}
        </View>
        <View style={styles.romInfo}>
          <Text style={styles.romName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.romConsole}>{item.console}</Text>
          {item.description && (
            <Text style={styles.romDescription} numberOfLines={2}>
              {item.description}
            </Text>
          )}
        </View>
        <View style={styles.playIconContainer}>
          <Text style={styles.playIcon}>▶</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>🎮</Text>
      <Text style={styles.emptyTitle}>No Games Available</Text>
      <Text style={styles.emptySubtitle}>
        Upload ROMs to the server to start playing
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196f3" />
          <Text style={styles.loadingText}>Loading games...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Connection Error</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.serverInfo}>Server: {getServerUrl()}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchRoms}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cloud Gaming</Text>
        <Text style={styles.headerSubtitle}>Select a game to play</Text>
      </View>

      {/* ROM List */}
      <FlatList
        data={roms}
        renderItem={renderRomItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={renderEmptyList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#2196f3"
            colors={["#2196f3"]}
          />
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a2a",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#888",
    marginTop: 4,
  },
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  romCard: {
    flexDirection: "row",
    backgroundColor: "#1e1e1e",
    borderRadius: 12,
    marginBottom: 12,
    padding: 12,
    alignItems: "center",
  },
  romImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#2a2a2a",
  },
  romImage: {
    width: "100%",
    height: "100%",
  },
  romImagePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#2a2a2a",
  },
  placeholderText: {
    fontSize: 32,
  },
  romInfo: {
    flex: 1,
    marginLeft: 12,
  },
  romName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  romConsole: {
    fontSize: 12,
    color: "#2196f3",
    marginTop: 4,
    fontWeight: "500",
  },
  romDescription: {
    fontSize: 12,
    color: "#888",
    marginTop: 4,
  },
  playIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#2196f3",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  playIcon: {
    color: "#fff",
    fontSize: 16,
    marginLeft: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#fff",
    fontSize: 16,
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#f44336",
    textAlign: "center",
    marginBottom: 8,
  },
  serverInfo: {
    fontSize: 12,
    color: "#888",
    fontFamily: "monospace",
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: "#2196f3",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#888",
    textAlign: "center",
  },
});
