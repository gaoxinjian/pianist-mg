// pages/index/index.js
Page({
  data: {
    gameState: 'menu', // menu, playing, over
    gameMode: '', // classic, arcade, zen
    score: 0,
    timeLeft: 30,
    board: [],
    rows: 4,
    cols: 3,
    gameTimer: null,
    dropTimer: null,
    isProcessing: false,
    windowHeight: 0
  },

  onLoad() {
    // 获取窗口高度
    const systemInfo = wx.getSystemInfoSync()
    this.setData({
      windowHeight: systemInfo.windowHeight
    })
  },

  onUnload() {
    this.clearAllTimers()
  },

  // 初始化游戏板(3列)
  initBoard() {
    const rows = 5
    const cols = 3
    let board = []
    
    for (let i = 0; i < rows; i++) {
      let row = []
      // 每行随机一个黑块位置
      const blackPos = Math.floor(Math.random() * cols)
      for (let j = 0; j < cols; j++) {
        row.push({
          type: j === blackPos ? 'black' : 'white',
          pressed: false
        })
      }
      board.push(row)
    }
    
    return board
  },

  // 初始化游戏板(4列)
  initBoard4() {
    const rows = 5
    const cols = 4
    let board = []
    
    for (let i = 0; i < rows; i++) {
      let row = []
      // 每行随机一个黑块位置
      const blackPos = Math.floor(Math.random() * cols)
      for (let j = 0; j < cols; j++) {
        row.push({
          type: j === blackPos ? 'black' : 'white',
          pressed: false
        })
      }
      board.push(row)
    }
    
    return board
  },

  // 经典模式 - 30秒计时（点击第一个方块开始）
  startClassic() {
    this.setData({
      gameState: 'playing',
      gameMode: 'classic',
      score: 0,
      timeLeft: 30,
      board: this.initBoard(),
      isProcessing: false,
      timerStarted: false,
      cols: 3
    })
  },

  // 经典模式4列 - 30秒计时（点击第一个方块开始）
  startClassic4() {
    this.setData({
      gameState: 'playing',
      gameMode: 'classic4',
      score: 0,
      timeLeft: 30,
      board: this.initBoard4(),
      isProcessing: false,
      timerStarted: false,
      cols: 4
    })
  },

  // 街机模式 - 黑块不断下落
  startArcade() {
    this.setData({
      gameState: 'playing',
      gameMode: 'arcade',
      score: 0,
      timeLeft: 0,
      board: this.initBoard(),
      isProcessing: false,
      timerStarted: false,
      dropOffset: 0, // 下落偏移量（像素）
      cols: 3
    })
  },

  // 街机模式4列 - 黑块不断下落
  startArcade4() {
    this.setData({
      gameState: 'playing',
      gameMode: 'arcade4',
      score: 0,
      timeLeft: 0,
      board: this.initBoard4(),
      isProcessing: false,
      timerStarted: false,
      dropOffset: 0,
      cols: 4
    })
  },

  // 禅模式 - 30秒纯比手速（点击第一个方块开始）
  startZen() {
    this.setData({
      gameState: 'playing',
      gameMode: 'zen',
      score: 0,
      timeLeft: 30,
      board: this.initBoard(),
      isProcessing: false,
      timerStarted: false
    })
  },

  // 倒计时
  startTimer() {
    const timer = setInterval(() => {
      const newTimeLeft = this.data.timeLeft - 1
      if (newTimeLeft <= 0) {
        this.gameOver()
      } else {
        this.setData({ timeLeft: newTimeLeft })
      }
    }, 1000)
    this.setData({ gameTimer: timer })
  },

  // 街机模式自动下落 - 平滑动画（使用 setInterval）
  startDropTimer() {
    // 每16ms（约60fps）更新一次，实现平滑下落
    const timer = setInterval(() => {
      if (this.data.gameState !== 'playing' || this.data.gameMode !== 'arcade') {
        clearInterval(timer)
        return
      }
      this.smoothDrop()
    }, 16)
    this.setData({ dropTimer: timer })
  },

  // 平滑下落
  smoothDrop() {
    const { board, dropOffset, windowHeight } = this.data
    
    // 计算每个方块的高度（游戏区域高度 / 行数）
    const blockHeight = windowHeight / 5 // 5行
    
    // 增加偏移量（恒定速度：每16ms移动1像素，约60像素/秒）
    const newOffset = dropOffset + 1
    
    // 当偏移量超过一个方块高度时，添加新行
    if (newOffset >= blockHeight) {
      // 检查当前目标行（最下面的未点击黑块所在行）是否超出屏幕
      const targetRow = this.findTargetRow()
      
      // 如果目标行是最下面一行且还未点击，游戏结束
      if (targetRow === board.length - 1) {
        const targetRowData = board[targetRow]
        const hasUnpressedBlack = targetRowData.some(block => block.type === 'black' && !block.pressed)
        
        if (hasUnpressedBlack) {
          this.gameOver()
          return
        }
      }
      
      // 所有行下移，顶部添加新行
      board.pop()
      const newRow = this.generateRow()
      board.unshift(newRow)
      
      this.setData({
        board: [...board],
        dropOffset: 0
      })
    } else {
      this.setData({ dropOffset: newOffset })
    }
  },

  // 点击方块
  onBlockTap(e) {
    const { row, col } = e.currentTarget.dataset
    const { board, gameMode, isProcessing } = this.data
    
    if (isProcessing || !board[row]) return
    
    const block = board[row][col]
    
    if (gameMode === 'arcade4') {
      // 街机模式：找到当前最下面的未点击黑块所在行
      const targetRow = this.findTargetRow()
      
      // 只能点击目标行的黑块
      if (row === targetRow && block.type === 'black') {
        this.handleBlackTap(row, col)
      } else {
        this.handleWhiteTap()
      }
    } else {
      // 经典/禅模式：只能点击最下面一行的黑块
      const isBottomRow = row === board.length - 1
      if (isBottomRow && block.type === 'black') {
        this.handleBlackTap(row, col)
      } else {
        this.handleWhiteTap()
      }
    }
  },

  // 找到街机模式当前目标行（最下面的未点击黑块所在行）
  findTargetRow() {
    const { board } = this.data
    // 从下往上找第一个有未点击黑块的行
    for (let i = board.length - 1; i >= 0; i--) {
      const hasUnpressedBlack = board[i].some(block => block.type === 'black' && !block.pressed)
      if (hasUnpressedBlack) {
        return i
      }
    }
    return -1
  },

  // 处理黑块点击
  handleBlackTap(row, col) {
    const { board, score, gameMode, timerStarted } = this.data
    
    // 第一次点击黑块时开始计时/下落
    if (!timerStarted) {
      this.setData({ timerStarted: true })
      if (gameMode === 'classic4' || gameMode === 'zen') {
        this.startTimer()
      } else if (gameMode === 'arcade4') {
        this.startDropTimer()
      }
    }
    
    const newScore = score + 1
    
    if (gameMode === 'arcade4') {
      // 街机模式：黑块变黄块，不消失，速度恒定
      board[row][col].type = 'yellow'
      board[row][col].pressed = true
      
      this.setData({
        board: [...board],
        score: newScore
      })
    } else {
      // 经典/禅模式：标记为已点击，然后移除
      board[row][col].pressed = true
      
      this.setData({
        board: [...board],
        score: newScore,
        isProcessing: true
      })
      
      setTimeout(() => {
        board.pop()
        const newRow = this.generateRow()
        board.unshift(newRow)
        
        this.setData({
          board: [...board],
          isProcessing: false
        })
      }, 100)
    }
  },

  // 处理白块点击
  handleWhiteTap() {
    // 点击白块，游戏结束
    this.gameOver()
  },

  // 生成新行
  generateRow() {
    const cols = this.data.cols || 3
    const blackPos = Math.floor(Math.random() * cols)
    let row = []
    for (let j = 0; j < cols; j++) {
      row.push({
        type: j === blackPos ? 'black' : 'white',
        pressed: false
      })
    }
    return row
  },

  // 游戏结束
  gameOver() {
    this.clearAllTimers()
    this.setData({ gameState: 'over' })
  },

  // 重新开始
  restartGame() {
    const { gameMode } = this.data
    this.clearAllTimers()
    
    if (gameMode === 'classic4') {
      this.startClassic4()
    } else if (gameMode === 'arcade4') {
      this.startArcade4()
    } else if (gameMode === 'zen') {
      this.startZen()
    }
  },

  // 清除所有定时器
  clearAllTimers() {
    if (this.data.gameTimer) {
      clearInterval(this.data.gameTimer)
      this.setData({ gameTimer: null })
    }
    if (this.data.dropTimer) {
      clearInterval(this.data.dropTimer)
      this.setData({ dropTimer: null })
    }
  },

  // 返回菜单
  backToMenu() {
    this.clearAllTimers()
    this.setData({
      gameState: 'menu',
      gameMode: '',
      score: 0,
      timeLeft: 30,
      board: [],
      timerStarted: false,
      dropOffset: 0
    })
  }
})