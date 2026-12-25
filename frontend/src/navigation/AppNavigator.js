import React, { useMemo } from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../context/AppContext";
import { sizes, spacing } from "../theme";

import DashboardScreen from "../screens/DashboardScreen";
import ClientsScreen from "../screens/ClientsScreen";
import ClientDetailScreen from "../screens/ClientDetailScreen";
import ClientFormScreen from "../screens/ClientFormScreen";
import VehiclesScreen from "../screens/VehiclesScreen";
import VehicleDetailScreen from "../screens/VehicleDetailScreen";
import TasksScreen from "../screens/TasksScreen";
import TaskFormScreen from "../screens/TaskFormScreen";
import AppointmentsScreen from "../screens/AppointmentsScreen";
import AppointmentFormScreen from "../screens/AppointmentFormScreen";
import ServiceNotesScreen from "../screens/ServiceNotesScreen";
import ServiceNoteFormScreen from "../screens/ServiceNoteFormScreen";
import SettingsScreen from "../screens/SettingsScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function stackScreenOptions(theme, title) {
  return {
    title,
    headerStyle: { backgroundColor: theme.headerBg },
    headerTintColor: theme.text,
    headerTitleStyle: styles.headerTitle,
    headerShadowVisible: false,
    headerTitleAlign: "left",
    contentStyle: { backgroundColor: theme.bg },
  };
}

function makeStack(screens) {
  return function StackComp() {
    const { theme } = useApp();
    return (
      <Stack.Navigator
        screenOptions={stackScreenOptions(theme, screens[0].title)}
      >
        {screens.map((s, index) => (
          <Stack.Screen
            key={s.name}
            name={s.name}
            component={s.component}
            options={({ navigation }) => ({
              title: s.title,
              headerBackVisible: false,
              headerLeft:
                index === 0
                  ? undefined
                  : () => (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Voltar"
                        activeOpacity={0.7}
                        hitSlop={10}
                        style={styles.headerBackBtn}
                        onPress={() => {
                          if (navigation.canGoBack()) navigation.goBack();
                          else navigation.replace(screens[0].name);
                        }}
                      >
                        <Ionicons
                          name="chevron-back"
                          size={22}
                          color={theme.text}
                        />
                      </TouchableOpacity>
                    ),
            })}
          />
        ))}
      </Stack.Navigator>
    );
  };
}

const ClientsStack = makeStack([
  { name: "ClientsList", component: ClientsScreen, title: "Clientes" },
  {
    name: "ClientDetail",
    component: ClientDetailScreen,
    title: "Perfil do cliente",
  },
  { name: "ClientForm", component: ClientFormScreen, title: "Cliente" },
]);

const VehiclesStack = makeStack([
  { name: "VehiclesList", component: VehiclesScreen, title: "Veículos" },
  {
    name: "VehicleDetail",
    component: VehicleDetailScreen,
    title: "Detalhes do veículo",
  },
]);

const TasksStack = makeStack([
  { name: "TasksList", component: TasksScreen, title: "Serviços" },
  { name: "TaskForm", component: TaskFormScreen, title: "Serviço" },
]);

const AgendaStack = makeStack([
  {
    name: "AppointmentsList",
    component: AppointmentsScreen,
    title: "Agendamentos",
  },
  {
    name: "AppointmentForm",
    component: AppointmentFormScreen,
    title: "Agendamento",
  },
]);

const NotesStack = makeStack([
  {
    name: "NotesList",
    component: ServiceNotesScreen,
    title: "Notas de Serviço",
  },
  {
    name: "NoteForm",
    component: ServiceNoteFormScreen,
    title: "Nota de Serviço",
  },
]);

const MoreStack = makeStack([
  { name: "Settings", component: SettingsScreen, title: "Configurações" },
]);

const TAB_ICONS = {
  Dashboard: ["grid", "grid-outline"],
  Clientes: ["people", "people-outline"],
  Veículos: ["car", "car-outline"],
  Serviços: ["construct", "construct-outline"],
  Agenda: ["calendar", "calendar-outline"],
  Notas: ["document-text", "document-text-outline"],
  Ajustes: ["settings", "settings-outline"],
};

export default function AppNavigator() {
  const insets = useSafeAreaInsets();
  const { theme, themeName } = useApp();
  const bottomPad = Math.max(insets.bottom, 10);

  const navTheme = useMemo(
    () => ({
      ...(themeName === "light" ? DefaultTheme : DarkTheme),
      colors: {
        ...(themeName === "light" ? DefaultTheme.colors : DarkTheme.colors),
        background: theme.bg,
        card: theme.surface,
        border: theme.line,
        text: theme.text,
        primary: theme.blue,
      },
    }),
    [theme, themeName],
  );

  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarShowLabel: true,
          tabBarStyle: [
            styles.tabBar,
            {
              backgroundColor: theme.surface,
              borderTopColor: theme.line,
              height: sizes.tabBarBaseHeight + bottomPad,
              paddingBottom: bottomPad + spacing.xxs,
            },
          ],
          tabBarItemStyle: styles.tabBarItem,
          tabBarIconStyle: styles.tabBarIcon,
          tabBarActiveTintColor: theme.tabActive,
          tabBarInactiveTintColor: theme.tabInactive,
          tabBarLabelStyle: styles.tabBarLabel,
          tabBarIcon: ({ color, focused }) => {
            const pair = TAB_ICONS[route.name];
            const name = pair
              ? focused
                ? pair[0]
                : pair[1]
              : "ellipse-outline";
            return <Ionicons name={name} size={21} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ headerShown: false }}
        />
        <Tab.Screen name="Clientes" component={ClientsStack} />
        <Tab.Screen name="Veículos" component={VehiclesStack} />
        <Tab.Screen name="Serviços" component={TasksStack} />
        <Tab.Screen name="Agenda" component={AgendaStack} />
        <Tab.Screen name="Notas" component={NotesStack} />
        <Tab.Screen name="Ajustes" component={MoreStack} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  headerTitle: {
    fontWeight: "700",
    fontSize: 17,
  },
  headerBackBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 2,
    marginRight: 2,
    borderRadius: 20,
  },
  tabBar: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xxs,
    elevation: 0,
  },
  tabBarItem: {
    paddingVertical: 0,
  },
  tabBarIcon: {
    marginTop: 0,
    marginBottom: 2,
  },
  tabBarLabel: {
    fontSize: 10,
    fontWeight: "700",
    marginTop: 2,
    marginBottom: 0,
  },
});
