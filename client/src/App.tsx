//import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/components/Dashboard";
import NotFound from "@/pages/not-found";
// ⚡️ 1. 引入結果頁面元件 (你需要確保這個檔案存在)
import AnalysisResultsPage from "./components/AnalysisResultsPage"; 
import { Routes, Route } from 'react-router-dom'; 




// function Router() {
//   return (
//     <Switch>
//       <Route path="/" exact component={Dashboard} /> 
//       {/* ⚠️ 注意：對於根路徑，最好加上 exact 確保精確匹配 */}
//       {/* ⚡️ 2. 新增分析結果的路由 */}
//       <Route 
//           path="/analysis-results" 
//           component={AnalysisResultsPage} 
//       />     
//       {/* 3. NotFound 必須放在 Switch 的最後 */}
//       <Route component={NotFound} /> 

//     </Switch>
//   );
// }


// ⚡️ 確保這個函式包含了所有 Providers
export default function App() {
  return (
    // 1. 將所有 Providers 包裹在最外層 (它們需要全域作用域)
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster /> {/* Toaster 不提供 Context，但通常放在頂層 */}
        
        {/* 2. <Routes> 必須在 BrowserRouter (main.tsx) 之後，但在 Dashboard 需要的任何其他 Provider 內部 */}
        <Routes> 
          <Route path="/" element={<Dashboard />} /> 
          <Route 
              path="/analysis-results" 
              element={<AnalysisResultsPage />} 
          />
          <Route path="*" element={<NotFound />} /> 
        </Routes>

      </TooltipProvider>
    </QueryClientProvider>
  );
}


// function Router() {
//   return (
//     <Routes>
//       <Route path="/" element={<Dashboard />} /> 
//       <Route path="/analysis-results" element={<AnalysisResultsPage />} />
//       {/* v6 中，用 path="*" 代替 NotFound */}
//       <Route path="*" element={<NotFound />} /> 
//     </Routes>
//   );
// }


// function App() {
//   return (
//     <QueryClientProvider client={queryClient}>
//       <TooltipProvider>
//         <Toaster />
//         <Router />
//       </TooltipProvider>
//     </QueryClientProvider>
//   );
// }

// export default App;