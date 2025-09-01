import { Redirect } from 'expo-router';
import "../services/openMeteo";

export default function Home() {
  return <Redirect href="/create_account" />;
}
