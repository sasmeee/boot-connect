import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";

export default function App() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 p-6">
      <ThemeToggle />
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Theme test</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Badge>Android running</Badge>
          <Progress value={78} />
          <label className="flex items-center justify-between text-sm">
            Autopilot <Switch defaultChecked />
          </label>
          <Button>Start phone</Button>
        </CardContent>
      </Card>
    </div>
  );
}
