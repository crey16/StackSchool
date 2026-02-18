import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuthStore } from "./stores/authStore";
import { useProgressStore } from "./stores/progressStore";
import { getMe } from "./api/client";
import LoginScreen from "./screens/LoginScreen";
import RegisterScreen from "./screens/RegisterScreen";
import ForgotPasswordScreen from "./screens/ForgotPasswordScreen";
import ResetPasswordScreen from "./screens/ResetPasswordScreen";
import HomeScreen from "./screens/HomeScreen";
import ModuleDetailScreen from "./screens/ModuleDetailScreen";
import LessonPlayerScreen from "./screens/LessonPlayerScreen";
import ScenarioPlayerScreen from "./screens/ScenarioPlayerScreen";
import ActivityCalendarScreen from "./screens/ActivityCalendarScreen";
import DailyLessonScreen from "./screens/DailyLessonScreen";
import FriendsScreen from "./screens/FriendsScreen";
import AddFriendsScreen from "./screens/AddFriendsScreen";
import FriendRequestsScreen from "./screens/FriendRequestsScreen";
import type { LessonContentJson } from "./types";

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  ModuleDetail: { moduleId: number; moduleTitle: string };
  LessonPlayer: {
    lessonId: number;
    lessonTitle: string;
    contentJson: LessonContentJson;
  };
  ScenarioPlayer:
    | {
        skillTag?: string | null;
        difficulty?: number | null;
        moduleId?: number | null;
      }
    | undefined;
  ActivityCalendar: undefined;
  DailyLesson: undefined;
  Friends: undefined;
  AddFriends: undefined;
  FriendRequests: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

const screenOptions = {
  headerStyle: { backgroundColor: "#08111f" },
  headerTintColor: "#f1f5f9",
  headerTitleStyle: { fontWeight: "600" as const },
  contentStyle: { backgroundColor: "#08111f" },
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{ ...screenOptions, headerShown: false }}
    >
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
      <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <AuthStack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </AuthStack.Navigator>
  );
}

function AppNavigator() {
  return (
    <AppStack.Navigator screenOptions={screenOptions}>
      <AppStack.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <AppStack.Screen
        name="ModuleDetail"
        component={ModuleDetailScreen}
        options={{ title: "Module" }}
      />
      <AppStack.Screen
        name="LessonPlayer"
        component={LessonPlayerScreen}
        options={{ title: "Lesson" }}
      />
      <AppStack.Screen
        name="ScenarioPlayer"
        component={ScenarioPlayerScreen}
        options={{ title: "Practice Hand" }}
      />
      <AppStack.Screen
        name="ActivityCalendar"
        component={ActivityCalendarScreen}
        options={{ headerShown: false }}
      />
      <AppStack.Screen
        name="DailyLesson"
        component={DailyLessonScreen}
        options={{ title: "Daily Lesson" }}
      />
      <AppStack.Screen
        name="Friends"
        component={FriendsScreen}
        options={{ title: "Friends" }}
      />
      <AppStack.Screen
        name="AddFriends"
        component={AddFriendsScreen}
        options={{ title: "Add Friends" }}
      />
      <AppStack.Screen
        name="FriendRequests"
        component={FriendRequestsScreen}
        options={{ title: "Friend Requests" }}
      />
    </AppStack.Navigator>
  );
}

export default function RootNavigator() {
  const token = useAuthStore((s) => s.token);
  const isLoading = useAuthStore((s) => s.isLoading);
  const loadTokens = useAuthStore((s) => s.loadTokens);
  const setUser = useAuthStore((s) => s.setUser);
  const loadProgress = useProgressStore((s) => s.loadProgress);

  useEffect(() => {
    loadTokens();
  }, []);

  useEffect(() => {
    if (token) {
      getMe().then(setUser).catch(() => {});
      loadProgress();
    }
  }, [token]);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#08111f",
        }}
      >
        <ActivityIndicator size="large" color="#22c55e" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {token ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
