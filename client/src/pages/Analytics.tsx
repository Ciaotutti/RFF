import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  TrendingUp, 
  TrendingDown,
  PoundSterling,
  ShoppingBag,
  Users,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Download
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line
} from 'recharts';

const revenueData = [
  { month: 'Jan', revenue: 4200, sales: 156 },
  { month: 'Feb', revenue: 3800, sales: 142 },
  { month: 'Mar', revenue: 5100, sales: 189 },
  { month: 'Apr', revenue: 4600, sales: 171 },
  { month: 'May', revenue: 5800, sales: 215 },
  { month: 'Jun', revenue: 6200, sales: 231 },
  { month: 'Jul', revenue: 7100, sales: 264 },
  { month: 'Aug', revenue: 6800, sales: 253 },
  { month: 'Sep', revenue: 5900, sales: 219 },
  { month: 'Oct', revenue: 6400, sales: 238 },
  { month: 'Nov', revenue: 7200, sales: 267 },
  { month: 'Dec', revenue: 8100, sales: 301 },
];

const productData = [
  { name: 'Sourdough Loaf', sales: 487, revenue: 2922, growth: 12 },
  { name: 'Croissants (6pk)', sales: 324, revenue: 2268, growth: 8 },
  { name: 'Cinnamon Rolls', sales: 256, revenue: 1280, growth: 23 },
  { name: 'Baguette', sales: 198, revenue: 594, growth: -5 },
  { name: 'Focaccia', sales: 167, revenue: 835, growth: 15 },
];

const marketPerformance = [
  { name: "King's Cross", revenue: 12400, percentage: 42 },
  { name: "Canopy Market", revenue: 8200, percentage: 28 },
  { name: "Elephant Park", revenue: 5600, percentage: 19 },
  { name: "Euston Station", revenue: 3200, percentage: 11 },
];

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

const weeklyData = [
  { day: 'Mon', customers: 45 },
  { day: 'Tue', customers: 62 },
  { day: 'Wed', customers: 78 },
  { day: 'Thu', customers: 84 },
  { day: 'Fri', customers: 112 },
  { day: 'Sat', customers: 156 },
  { day: 'Sun', customers: 134 },
];

export default function Analytics() {
  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Sales Analytics</h1>
          <p className="text-muted-foreground mt-1">Track your performance and insights</p>
        </div>
        <Button variant="outline" className="gap-2" data-testid="button-export">
          <Download className="h-4 w-4" />
          Export Report
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <PoundSterling className="h-6 w-6 text-primary" />
              </div>
              <Badge className="bg-green-100 text-green-700 gap-1">
                <ArrowUpRight className="h-3 w-3" /> 12%
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Total Revenue</p>
            <p className="text-3xl font-bold" data-testid="text-total-revenue">£71,200</p>
            <p className="text-xs text-muted-foreground mt-1">vs £63,570 last year</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <ShoppingBag className="h-6 w-6 text-blue-600" />
              </div>
              <Badge className="bg-green-100 text-green-700 gap-1">
                <ArrowUpRight className="h-3 w-3" /> 8%
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Total Sales</p>
            <p className="text-3xl font-bold" data-testid="text-total-sales">2,646</p>
            <p className="text-xs text-muted-foreground mt-1">transactions this year</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-amber-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-amber-600" />
              </div>
              <Badge className="bg-green-100 text-green-700 gap-1">
                <ArrowUpRight className="h-3 w-3" /> 24%
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Repeat Customers</p>
            <p className="text-3xl font-bold" data-testid="text-repeat-customers">847</p>
            <p className="text-xs text-muted-foreground mt-1">32% of total customers</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-violet-100 flex items-center justify-center">
                <Calendar className="h-6 w-6 text-violet-600" />
              </div>
              <Badge className="bg-red-100 text-red-700 gap-1">
                <ArrowDownRight className="h-3 w-3" /> 2%
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Markets Attended</p>
            <p className="text-3xl font-bold" data-testid="text-markets-attended">48</p>
            <p className="text-xs text-muted-foreground mt-1">across 4 venues</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="products" data-testid="tab-products">Products</TabsTrigger>
          <TabsTrigger value="markets" data-testid="tab-markets">Markets</TabsTrigger>
          <TabsTrigger value="customers" data-testid="tab-customers">Customers</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Revenue Over Time
                </CardTitle>
                <CardDescription>Monthly revenue and sales trends</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={revenueData}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis className="text-xs" tickFormatter={(value) => `£${value}`} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--background))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      formatter={(value: number) => [`£${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorRevenue)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Products</CardTitle>
                <CardDescription>Best performers this month</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {productData.slice(0, 4).map((product, index) => (
                  <div key={product.name} className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.sales} sold</p>
                    </div>
                    <Badge variant={product.growth > 0 ? "default" : "secondary"} className={product.growth > 0 ? "bg-green-100 text-green-700" : ""}>
                      {product.growth > 0 ? '+' : ''}{product.growth}%
                    </Badge>
                  </div>
                ))}
                <Button variant="ghost" className="w-full justify-between mt-2" data-testid="button-view-all-products">
                  View all products <ChevronRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="products" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Product Performance</CardTitle>
              <CardDescription>Revenue by product category</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={productData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(value) => `£${value}`} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="markets" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue by Market</CardTitle>
                <CardDescription>Performance across venues</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={marketPerformance}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={4}
                      dataKey="revenue"
                    >
                      {marketPerformance.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--background))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      formatter={(value: number) => [`£${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Market Breakdown</CardTitle>
                <CardDescription>Detailed venue performance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {marketPerformance.map((market, index) => (
                  <div key={market.name} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{market.name}</span>
                      <span className="text-sm text-muted-foreground">£{market.revenue.toLocaleString()}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${market.percentage}%`,
                          backgroundColor: COLORS[index]
                        }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="customers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Customer Traffic</CardTitle>
              <CardDescription>Average customers by day of week</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="customers" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Layout>
  );
}