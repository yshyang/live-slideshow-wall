const canvas = document.getElementById('cardCanvas');
const ctx = canvas.getContext('2d');

let bgImages = [];           
let currentBgImg = new Image(); 
let userImg = null;          

let selectedObject = 'text'; 

// 控制點與判定半徑
const HANDLE_SIZE = 28; 
const HIT_SLOP = 35; 
const ROTATE_HANDLE_OFFSET = 45; 

// 照片控制狀態
let photoX = 0, photoY = 0;   
let photoScale = 1;          
let photoAngle = 0;          

// 文字設定
const MIN_FONT_SIZE = 28; 
let textConfig = {
    content: "我是某某\n 恭賀新禧百年好合！",
    color: "#ff0000",
    fontFamily: "'Noto Sans TC', sans-serif",
    x: 0,
    y: 0,
    width: 240,       
    height: 100,      
    angle: 0,
    fontSize: 36      
};

// 互動手勢狀態
let activeHandle = null;     
let startPos = { x: 0, y: 0 };
let initialTargetState = {}; 
let isDraggingText = false;