// Hardcoded development data for testing without making expensive API calls
// Includes both YouTube transcript and segmentation results

interface YouTubeTranscript {
  text: string;
  start: number;
  duration: number;
}

interface Chapter {
  start: string;
  end: string;
  title: string;
  summary: string;
}

interface SegmentationResult {
  chapters: Chapter[];
}

// Hardcoded YouTube transcript for development mode
export const hardcodedYouTubeTranscript: YouTubeTranscript[] = [
  // 第 1 章: Introduction to React and its Ecosystem (00:00:00 - 00:04:56 = 0 - 296 秒)
  { text: "Hello and welcome to this video about React development.", start: 0.0, duration: 2.8 },
  { text: "Today we'll explore ReactJS, the leading JavaScript library for dynamic user interfaces.", start: 2.8, duration: 4.2 },
  { text: "React is widely used in modern web and mobile development through React Native and Next.js.", start: 7.0, duration: 4.5 },
  { text: "Its core strength comes from the Virtual DOM, which enables fast and efficient UI updates.", start: 11.5, duration: 4.1 },
  { text: "The Virtual DOM only modifies necessary parts of the real DOM, improving performance.", start: 15.6, duration: 3.9 },
  { text: "Let's dive into React's ecosystem and see why it's so popular among developers.", start: 19.5, duration: 3.7 },

  // 第 2 章: Setting Up the Development Environment (00:04:56 - 00:14:37 = 296 - 877 秒)
  { text: "Now let's set up our development environment for React.", start: 296.0, duration: 3.2 },
  { text: "First, you'll need Node.js and npm installed on your system.", start: 299.2, duration: 3.5 },
  { text: "We recommend using a code editor like WebStorm for the best development experience.", start: 302.7, duration: 4.0 },
  { text: "Don't forget to install Git for version control.", start: 306.7, duration: 2.8 },
  { text: "Let's initialize a new React project using Vite for faster performance.", start: 309.5, duration: 3.8 },
  { text: "We'll explain the purpose of key files like package.json, index.html, and the src folder.", start: 313.3, duration: 4.2 },

  // 第 3 章: React Fundamentals: Components, Props, and Styling (00:14:37 - 00:26:14 = 877 - 1574 秒)
  { text: "Next, let's cover the core fundamentals of React.", start: 877.0, duration: 2.9 },
  { text: "We'll use modern functional arrow components for building our UI.", start: 879.9, duration: 3.6 },
  { text: "Component reusability is one of React's most powerful features.", start: 883.5, duration: 3.1 },
  { text: "Props allow us to pass data between components in a read-only manner.", start: 886.6, duration: 3.4 },
  { text: "Let's explore different styling methods compatible with React.", start: 890.0, duration: 3.0 },
  { text: "You can use external CSS, inline styles, or the utility-first Tailwind CSS.", start: 893.0, duration: 3.7 },
  { text: "Tailwind CSS version 4.0 offers great flexibility for styling React components.", start: 896.7, duration: 3.5 },

  // 第 4 章: State Management with useState Hook (00:26:14 - 00:34:25 = 1574 - 2065 秒)
  { text: "Now let's learn about React State, the 'brain' of our components.", start: 1574.0, duration: 3.3 },
  { text: "State handles data that changes over time in our application.", start: 1577.3, duration: 3.0 },
  { text: "The useState hook lets us create, read, and update state in functional components.", start: 1580.3, duration: 4.1 },
  { text: "When state changes, React automatically updates the UI to reflect those changes.", start: 1584.4, duration: 3.6 },
  { text: "We'll demonstrate conditional rendering based on state values.", start: 1588.0, duration: 3.2 },
  { text: "Let's see how state updates trigger instantaneous UI changes.", start: 1591.2, duration: 3.0 },

  // 第 5 章: Side Effects with useEffect Hook & Conditional Rendering (00:34:25 - 00:43:24 = 2065 - 2604 秒)
  { text: "Next up is the useEffect hook for managing side effects.", start: 2065.0, duration: 3.1 },
  { text: "Side effects include actions like logging or fetching data from APIs.", start: 2068.1, duration: 3.4 },
  { text: "The dependency array is crucial for controlling when effects run.", start: 2071.5, duration: 3.3 },
  { text: "We can make effects run only on mount, on unmount, or when specific values change.", start: 2074.8, duration: 4.0 },
  { text: "Let's explore advanced conditional rendering techniques in React.", start: 2078.8, duration: 3.2 },
  { text: "We'll cover ternary operators, logical &&, and switch statements for rendering.", start: 2082.0, duration: 3.5 },

  // 第 6 章: Building the Movie App UI and Handling Search Input (00:43:24 - 01:03:13 = 2604 - 3793 秒)
  { text: "Now let's build a full-featured movie application with React.", start: 2604.0, duration: 3.4 },
  { text: "We'll use Tailwind CSS version 4.0 for styling our UI components.", start: 2607.4, duration: 3.2 },
  { text: "First, let's establish the basic UI structure of our movie app.", start: 2610.6, duration: 3.1 },
  { text: "We'll create a reusable Search component for user input.", start: 2613.7, duration: 2.9 },
  { text: "State management is key here - we'll manage the search term in the parent component.", start: 2616.6, duration: 4.0 },
  { text: "We'll pass the search term down to the Search component via props.", start: 2620.6, duration: 3.3 },
  { text: "Let's implement the search input handling and state updates.", start: 2623.9, duration: 3.1 },

  // 第 7 章: API Calls, Movie List Rendering, and Search Optimization (01:03:13 - 01:38:52 = 3793 - 5932 秒)
  { text: "Now we'll fetch movie data from the TMDB API.", start: 3793.0, duration: 2.8 },
  { text: "We'll use the fetch API within useEffect to make our API calls.", start: 3795.8, duration: 3.4 },
  { text: "Always store API keys securely using environment variables.", start: 3799.2, duration: 3.2 },
  { text: "Let's create a dedicated MovieCard component to display movie data.", start: 3802.4, duration: 3.5 },
  { text: "The MovieCard will receive movie data as props and render it visually.", start: 3805.9, duration: 3.7 },
  { text: "We need to optimize search with input debouncing to prevent excessive API calls.", start: 3809.6, duration: 4.1 },
  { text: "Debouncing will delay API calls until the user stops typing for a short period.", start: 3813.7, duration: 3.3 },

  // 第 8 章: Implementing the Trending Movies Feature with Appwrite (01:38:52 - 02:03:36 = 5932 - 7416 秒)
  { text: "Let's add a trending movies feature using Appwrite BaaS.", start: 5932.0, duration: 3.4 },
  { text: "Appwrite will act as our backend database for storing search metrics.", start: 5935.4, duration: 3.6 },
  { text: "First, let's set up a new Appwrite project and configure the database.", start: 5939.0, duration: 4.0 },
  { text: "We'll collect and persist user search metrics to track popular searches.", start: 5943.0, duration: 3.5 },
  { text: "Let's create a function to fetch the top 5 most searched movies.", start: 5946.5, duration: 3.2 },
  { text: "This will complete the core functionality of our movie application.", start: 5949.7, duration: 3.1 },

  // 第 9 章: Building and Deploying the React App (02:03:36 - 02:07:22 = 7416 - 7642 秒)
  { text: "Now let's prepare our app for production.", start: 7416.0, duration: 2.7 },
  { text: "We'll create a production build using npm run build command.", start: 7418.7, duration: 3.0 },
  { text: "This generates optimized files ready for deployment.", start: 7421.7, duration: 2.8 },
  { text: "We'll deploy our React app to Hostinger for live hosting.", start: 7424.5, duration: 3.2 },
  { text: "Your completed project will be suitable for your professional portfolio.", start: 7427.7, duration: 3.5 },
  { text: "Thank you for watching this comprehensive React tutorial.", start: 7431.2, duration: 3.0 },
  { text: "We hope you enjoyed building the movie app and learning React fundamentals.", start: 7434.2, duration: 3.8 },
];

// Hardcoded segmentation result for development mode
export const hardcodedSegmentationResult: SegmentationResult = {
  "chapters": [
    {
      "start": "00:00:00",
      "end": "00:04:56",
      "title": "Introduction to React and its Ecosystem",
      "summary": "The video introduces ReactJS as the leading JavaScript library for building dynamic user interfaces, highlighting its popularity and foundational role in modern web and mobile development (via React Native and Next.js). It explains React's core power lies in the Virtual DOM, which ensures fast, dynamic updates by only modifying necessary parts of the real DOM."
    },
    {
      "start": "00:04:56",
      "end": "00:14:37",
      "title": "Setting Up the Development Environment",
      "summary": "This section guides the viewer through setting up the necessary tools, including Node.js (and npm), a code editor (like WebStorm), and Git. The video then demonstrates initializing a new React project using Vite for faster performance and explains the structure and purpose of key files (package.json, index.html, src folder) in a React application."
    },
    {
      "start": "00:14:37",
      "end": "00:26:14",
      "title": "React Fundamentals: Components, Props, and Styling",
      "summary": "The core concepts of React are introduced: components (using modern functional arrow components) and reusability. It explains how to pass data between components using Props (read-only properties) and explores various styling methods compatible with React, including external CSS, inline styles, and the modern utility-first approach of Tailwind CSS."
    },
    {
      "start": "00:26:14",
      "end": "00:34:25",
      "title": "State Management with useState Hook",
      "summary": "The fundamental concept of React State is introduced as a component's 'brain' for handling data that changes over time. Using the `useState` hook, the speaker demonstrates how to create, read, and update state, illustrating conditional rendering and the instantaneous UI updates that occur when state changes."
    },
    {
      "start": "00:34:25",
      "end": "00:43:24",
      "title": "Side Effects with useEffect Hook & Conditional Rendering",
      "summary": "The `useEffect` hook is explained as a tool for managing side effects like logging or data fetching. The importance of the dependency array is demonstrated, showing how to control when the effect runs (e.g., only on mount or when specific state/props change). This section also details advanced conditional rendering techniques."
    },
    {
      "start": "00:43:24",
      "end": "01:03:13",
      "title": "Building the Movie App UI and Handling Search Input",
      "summary": "The project shifts focus to building a full-featured movie application. The UI structure is established using Tailwind CSS (version 4.0), and a reusable `Search` component is created. State management is crucial here, as the search term state is managed in the parent component and passed down via props to the search input."
    },
    {
      "start": "01:03:13",
      "end": "01:38:52",
      "title": "API Calls, Movie List Rendering, and Search Optimization",
      "summary": "The video explains how to fetch external data using the TMDB API and the `fetch` API within `useEffect`. It introduces environment variables for securely storing API keys. A dedicated `MovieCard` component is developed to display fetched data visually, and the search functionality is optimized using input debouncing to prevent excessive API calls."
    },
    {
      "start": "01:38:52",
      "end": "02:03:36",
      "title": "Implementing the Trending Movies Feature with Appwrite",
      "summary": "To build the trending feature, the concept of a database is introduced using Appwrite as a Backend as a Service. The process of setting up an Appwrite project, collecting, and persisting user search metrics is shown. A separate function is created to fetch and display the top 5 most searched movies, completing the core app functionality."
    },
    {
      "start": "02:03:36",
      "end": "02:07:22",
      "title": "Building and Deploying the React App",
      "summary": "The final chapter covers how to create a production build of the React application using `npm run build`. The resulting files are then deployed live onto the internet using Hostinger, providing a completed project suitable for showcasing in a professional portfolio."
    }
  ]
};