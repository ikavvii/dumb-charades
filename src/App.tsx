import { useEffect, useRef, useState } from 'react'
import './App.css'

function App () {
  const [words, setWords] = useState<string[]>([])

  const [currentWord, setCurrentWord] = useState('Hello, There!')

  const [usedWords, setUsedWords] = useState<string[]>(() => {
    // Initialize from localStorage or empty array
    const saved = localStorage.getItem('usedWords')
    return saved ? JSON.parse(saved) : []
  })

  const [buttonDisabled, setButtonDisabled] = useState(false)

  const [timeLeft, setTimeLeft] = useState<number | null>(null)

  const [loggedTimeLeft, setLoggedTimeLeft] = useState<number | null>(null)

  const [showWord, setShowWord] = useState(false)

  const endTimeRef = useRef<number | null>(null)

  const animationFrameRef = useRef<number | null>(null)

  useEffect(() => {
    fetch('/words.txt')
      .then(response => response.text())
      .then(text => {
        // Split the text file by newlines and remove empty lines
        const words = text.split('\n').filter(word => word.trim() !== '')
        setWords(words)
      })
      .catch(error => console.log('Error loading words', error))
  }, [])

  // Load used words from localStorage on component mount
  useEffect(() => {
    const savedUsedWords = localStorage.getItem('usedWords')
    if (savedUsedWords) {
      setUsedWords(JSON.parse(savedUsedWords))
    }
  }, [])

  // Save used words to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('usedWords', JSON.stringify(usedWords))
  }, [usedWords])

  useEffect(() => {
    let wordTimer: number | undefined

    if (currentWord) {
      setShowWord(true)

      if (
        currentWord !== 'No more words!' &&
        currentWord !== 'Hello, There!' &&
        currentWord !== 'Time is up!'
      ) {
        setButtonDisabled(true)
        wordTimer = setTimeout(() => {
          setTimeLeft(60)
          setShowWord(false)

          const context = new AudioContext()
          const oscillator = context.createOscillator()
          oscillator.type = 'sine'
          oscillator.frequency.value = 800
          oscillator.connect(context.destination)
          oscillator.start()
          // Beep for 500 milliseconds
          setTimeout(function () {
            oscillator.stop()
          }, 500)

          // Set the end time when timer starts

          endTimeRef.current = Date.now() + 60000
        }, 5000)
      }

      if (currentWord === 'Time is up!') {
        wordTimer = setTimeout(() => {
          setCurrentWord('Hello, There!')
        }, 5000)
      }

      return () => {
        clearTimeout(wordTimer)
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
        }
      }
    }
  }, [currentWord])

  useEffect(() => {
    const updateTimer = () => {
      if (endTimeRef.current && timeLeft !== null) {
        const now = Date.now()
        const remaining = Math.ceil((endTimeRef.current - now) / 1000)

        if (remaining <= 0) {
          const context = new AudioContext()
          const oscillator = context.createOscillator()
          oscillator.type = 'sine'
          oscillator.frequency.value = 800
          oscillator.connect(context.destination)
          oscillator.start()
          setTimeout(function () {
            oscillator.stop()
          }, 1000)

          setCurrentWord('Time is up!')
          setShowWord(true)
          setTimeLeft(null)
          setButtonDisabled(false)
          endTimeRef.current = null
        } else {
          setTimeLeft(remaining)
          animationFrameRef.current = requestAnimationFrame(updateTimer)
        }
      }
    }

    if (timeLeft !== null) {
      animationFrameRef.current = requestAnimationFrame(updateTimer)
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [timeLeft])

  const pickNewWord = () => {
    setButtonDisabled(true)
    // Save used words to localStorage whenever they change
    const availableWords = words.filter(word => !usedWords.includes(word))

    if (availableWords.length === 0) {
      setCurrentWord('No more words!')
      return
    }

    const randomIndex = Math.floor(Math.random() * availableWords.length)
    const newWord = availableWords[randomIndex]

    setCurrentWord(newWord)
    setUsedWords([...usedWords, newWord])
    setTimeLeft(null)
    endTimeRef.current = null
  }

  const resetGame = () => {
    setUsedWords([])
    setCurrentWord('Hello, There!')
    setTimeLeft(null)
    setButtonDisabled(false)
    endTimeRef.current = null
    localStorage.removeItem('usedWords')
  }

  const logTimeLeft = () => {
    console.log(`${currentWord}: ${timeLeft}`)
    setLoggedTimeLeft(timeLeft)
  }

  return (
    <>
      <div></div>
      {showWord && <h1>{currentWord}</h1>}
      {timeLeft !== null && timeLeft > 0 && <h1>{timeLeft} seconds left</h1>}
      <div className='card'>
        {!buttonDisabled && (
          <button onClick={pickNewWord} disabled={buttonDisabled}>
            Play Dumb
          </button>
        )}
        {buttonDisabled && <button onClick={logTimeLeft}>Log time</button>}
        <p>
          <i>*dumb</i> - temporarily unable or unwilling to speak.
        </p>
      </div>
      <p className='instructions'>
        Click on the <b>Play Dumb</b> button to play the game.
      </p>
      <small>
        {currentWord}{' '}
        {loggedTimeLeft && ` - ${loggedTimeLeft} seconds remaining`}
      </small>
      <button onClick={resetGame} id='reset-button' disabled={buttonDisabled}>
        Reset Game
      </button>
    </>
  )
}

export default App
