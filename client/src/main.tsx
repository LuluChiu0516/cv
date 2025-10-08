import React from 'react'; 
//import ReactDOM from "react-dom"; 
import { createRoot } from "react-dom/client"; // ⚠️ 注意：你已經引入了 createRoot，但下方使用了 ReactDOM.createRoot
import App from "./App";
import "./index.css";
import { BrowserRouter } from 'react-router-dom'; // ⚡️ 關鍵的引入

// 1. 取得 DOM 節點
const container = document.getElementById('root');
// 2. 建立 Root
const root = createRoot(container!); // 這裡使用 createRoot

root.render( // ⚡️ 修正：使用 root.render
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

// ReactDOM.createRoot(document.getElementById('root')!).render(
//   <React.StrictMode>
//     <BrowserRouter>
//       <App /> {/* 這裡現在會渲染你的 <Routes> */}
//     </BrowserRouter>
//   </React.StrictMode>
// );
