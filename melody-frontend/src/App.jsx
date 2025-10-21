import React, { useState, useRef, useEffect, useCallback, useContext } from 'react';
import { createPortal } from 'react-dom';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Search, Home, Music, Disc, ListMusic, Heart, Clock, ChevronLeft, ChevronRight, Bell, User, Plus, BarChart, LogOut, LoaderCircle, X, MoreVertical, Sun, Moon, Settings, Mic2, Shuffle, Repeat, Repeat1, Share2, ListEnd, Trash2, Pencil, AlertTriangle, Users, Lock, Unlock, Guitar, Mic, Drum, Send } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    signInWithCustomToken,
    signInAnonymously
} from 'firebase/auth';
import {
    getFirestore,
    doc,
    setDoc,
    deleteDoc,
    collection,
    onSnapshot,
    addDoc,
    query,
    where,
    orderBy,
    Timestamp,
    getDoc,
    getDocs,
    updateDoc,
    limit,
    serverTimestamp,
    writeBatch
} from 'firebase/firestore';


// --- App Context for State Management ---
const AppContext = React.createContext();

// --- FIREBASE CONFIGURATION & INITIALIZATION ---
// Use the environment variables provided by the platform
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const YOUTUBE_API_KEY = "AIzaSyAz0-3sAi-u2vddKDXmTntlUNPtLekYBp8"; // For a real app, use environment variables for this key.

// --- HELPER FUNCTIONS ---
const formatTime = s => isNaN(s) ? "0:00" : `${Math.floor(s/60)}:${(Math.floor(s%60)+'').padStart(2,'0')}`;
const parseDuration=d=>{
    if (!d) return 0;
    const m=d.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!m) return 0;
    return(parseInt(m[1]||0))*3600+(parseInt(m[2]||0))*60+(parseInt(m[3]||0))
};
const shuffleArray = array => {
    let currentIndex = array.length,  randomIndex;
    while (currentIndex !== 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
    }
    return array;
}

// --- UI COMPONENTS ---

const ApiKeyMessage = ({ feature }) => (
    <div className="p-8 text-center bg-yellow-900/20 rounded-lg border border-yellow-700/50">
        <div className="flex justify-center mb-4">
            <AlertTriangle className="text-yellow-500" size={32} />
        </div>
        <h3 className="text-xl font-bold mb-2 text-white">YouTube API Key Required</h3>
        <p className="text-neutral-400">
            Please add your YouTube Data API v3 key in the source code to enable the "{feature}" feature.
            Your current key is either missing or invalid, causing a `403 Forbidden` error.
        </p>
    </div>
);


const LoadingScreen = () => (
    <div className="flex items-center justify-center h-screen bg-neutral-900 text-white">
        <div className="flex flex-col items-center gap-4">
            <LoaderCircle className="animate-spin text-violet-500" size={48} />
            <p className="text-lg font-semibold">Loading MelodyHub...</p>
        </div>
    </div>
);

const AuthPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLogin, setIsLogin] = useState(true);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                // Create a user profile document
                await setDoc(doc(db, 'users', userCredential.user.uid), {
                    email: userCredential.user.email,
                    createdAt: Timestamp.now()
                });
            }
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="flex items-center justify-center h-screen bg-neutral-900 text-white">
            <div className="w-full max-w-md p-8 space-y-6 bg-black rounded-lg shadow-lg">
                   <div className="flex items-center justify-center gap-2">
                       <Music className="text-violet-500" size={40}/>
                       <h1 className="text-3xl font-bold text-center">Welcome to MelodyHub</h1>
                   </div>
                <p className="text-center text-neutral-400">{isLogin ? 'Log in to continue.' : 'Create an account to get started.'}</p>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required className="w-full px-4 py-2 text-white bg-neutral-800 border border-neutral-700 rounded-md focus:outline-none focus:ring-2 focus:ring-violet-500" />
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required className="w-full px-4 py-2 text-white bg-neutral-800 border border-neutral-700 rounded-md focus:outline-none focus:ring-2 focus:ring-violet-500" />
                    <button type="submit" className="w-full py-2 px-4 bg-violet-600 hover:bg-violet-700 rounded-md font-semibold transition-colors">{isLogin ? 'Log In' : 'Sign Up'}</button>
                    {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                </form>
                <button onClick={() => setIsLogin(!isLogin)} className="w-full text-sm text-center text-violet-400 hover:underline">
                    {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Log In"}
                </button>
            </div>
        </div>
    );
};


const ApiKeyModal = ({ isOpen, onClose }) => {
    if (!isOpen) return null;
    return createPortal(
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-neutral-800 p-6 rounded-lg text-white max-w-sm text-center">
                <h2 className="text-xl font-bold mb-4">API Key Required</h2>
                <p className="mb-4 text-neutral-300">To use search and other features, please provide your YouTube Data API v3 key in the `YOUTUBE_API_KEY` constant in the source code.</p>
                <button onClick={onClose} className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-md font-semibold">Got it</button>
            </div>
        </div>,
        document.body
    );
};

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }) => {
    if (!isOpen) return null;
    return createPortal(
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-neutral-800 p-6 rounded-lg text-white max-w-sm w-full">
                <h2 className="text-xl font-bold mb-4">{title}</h2>
                <p className="mb-6 text-neutral-300">{message}</p>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-md hover:bg-neutral-700">Cancel</button>
                    <button onClick={onConfirm} className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md font-semibold">Confirm</button>
                </div>
            </div>
        </div>,
        document.body
    );
};

const CreatePlaylistModal = ({ isOpen, onClose, onCreate }) => {
    const [name, setName] = useState('');
    if(!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if(name.trim()) {
            onCreate(name.trim());
            setName('');
        }
    };
    
    return createPortal(
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-neutral-800 p-6 rounded-lg text-white max-w-sm w-full">
                <h2 className="text-xl font-bold mb-4">Create Playlist</h2>
                <form onSubmit={handleSubmit}>
                    <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Playlist Name" className="w-full px-4 py-2 text-white bg-neutral-700 rounded-md mb-4 focus:outline-none focus:ring-2 focus:ring-violet-500" />
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md hover:bg-neutral-700">Cancel</button>
                        <button type="submit" className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-md font-semibold">Create</button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

const LyricsView = ({ song, progress, lyrics, isLoading, lyricsError, onClose }) => {
    return createPortal(
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex flex-col">
            <div className="flex-shrink-0 p-4 flex justify-between items-center">
                <div className="flex items-center gap-4">
                       <img src={song.coverArt} alt={song.title} className="w-16 h-16 rounded-md"/>
                       <div>
                           <p className="text-xl font-bold text-white">{song.title}</p>
                           <p className="text-md text-neutral-300">{song.artist}</p>
                       </div>
                </div>
                <button onClick={onClose} className="text-neutral-300 hover:text-white"><X size={32}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 text-center">
                {isLoading && <LoaderCircle className="animate-spin mx-auto text-violet-400" size={48} />}
                {lyricsError && <p className="text-2xl text-neutral-400">{lyricsError}</p>}
                {lyrics && (
                    <p className="text-3xl lg:text-5xl font-bold whitespace-pre-wrap leading-loose text-neutral-300">
                        {lyrics}
                    </p>
                )}
            </div>
        </div>,
        document.body
    );
};

const Slider = ({ value, max, onChange, step = 1, disabled = false, onSeekCommit }) => {
    const p = max > 0 ? (value / max) * 100 : 0;
    return (
        <div className={`relative flex items-center h-3 group ${disabled ? 'opacity-50' : ''}`}>
            <input 
                type="range" 
                min="0" 
                max={max || 100} 
                value={value || 0} 
                step={step} 
                onChange={onChange} 
                onMouseUp={onSeekCommit}
                disabled={disabled} 
                className="absolute z-10 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed" 
            />
            <div className="relative w-full h-1 bg-gray-300 dark:bg-neutral-600 rounded-full pointer-events-none">
                <div className="absolute h-full bg-violet-600 rounded-full group-hover:bg-violet-500" style={{ width: `${p}%` }} />
                <div className="absolute w-3 h-3 bg-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity" style={{ top: '50%', left: `${p}%`, transform: 'translate(-50%, -50%)' }} />
            </div>
        </div>
    );
};

const Sidebar = ({ activeView, onViewChange, onCreatePlaylist, userPlaylists, activeViewId }) => {
    const NavButton = ({ view, label, icon: Icon }) => {
        const isActive = activeView === view && !activeViewId;
        return (
            <button
                onClick={() => onViewChange(view)}
                className={`flex w-full items-center gap-4 px-2 py-2 rounded-md font-semibold transition-colors ${isActive ? 'bg-violet-600 text-white' : 'hover:bg-neutral-700 text-white'}`}
            >
                <Icon size={24} />
                <span>{label}</span>
            </button>
        );
    };

    return(
        <aside className="hidden md:flex flex-col space-y-2 bg-black text-neutral-300 p-2 w-64">
               <div className="bg-neutral-900 rounded-lg p-2">
                   <div className="flex items-center gap-2 p-2">
                       <Music className="text-violet-500" size={32}/>
                       <h1 className="text-2xl font-bold text-white">MelodyHub</h1>
                   </div>
                   <nav className="flex flex-col space-y-1 mt-2">
                       <NavButton view="home" label="Home" icon={Home}/>
                       <NavButton view="browse" label="Browse" icon={Search}/>
                       <NavButton view="blend" label="Blend" icon={Users}/>
                       <NavButton view="jamSessions" label="Jam Sessions" icon={Mic}/>
                       <NavButton view="users" label="Users" icon={Users}/>
                       <NavButton view="aiRemix" label="AI Remix" icon={Guitar}/>
                       <NavButton view="lightShow" label="Light Show" icon={BarChart}/>
                   </nav>
               </div>
               <div className="bg-neutral-900 rounded-lg p-2 flex-1 overflow-y-auto">
                     <div className="flex justify-between items-center px-2 mb-2">
                        <h2 className="text-sm font-semibold text-neutral-400">Your Library</h2>
                        <button onClick={onCreatePlaylist} className="text-neutral-400 hover:text-white"><Plus size={20}/></button>
                     </div>
                     <div className="space-y-1">
                        <NavButton view="liked" label="Liked Songs" icon={Heart}/>
                        <NavButton view="playlists" label="Playlists" icon={ListMusic}/>
                        <hr className="border-neutral-700 my-2" />
                        {userPlaylists.map(p => (
                            <button key={p.id} onClick={() => onViewChange('playlist', p.id)} className={`block w-full text-left px-2 py-1 text-sm rounded transition-colors truncate ${activeView === 'playlist' && p.id === activeViewId ? 'text-white bg-neutral-700' : 'hover:bg-neutral-700'}`}>{p.name}</button>
                        ))}
                     </div>
               </div>
                <div className="p-2">
                   <button className="w-full mt-auto bg-gradient-to-r from-violet-600 to-purple-600 text-white font-bold py-2 px-4 rounded-full hover:opacity-90 transition-opacity">Upgrade to Premium</button>
                </div>
        </aside>
    );
};

const SongActionsMenu = ({ song, userPlaylists, onAddToPlaylist, onClose, onShare, onRemoveFromPlaylist }) => {
    const [showPlaylists, setShowPlaylists] = useState(false);
    
    return (
        <div className="absolute right-0 top-full mt-2 bg-white dark:bg-neutral-800 text-black dark:text-white rounded-md shadow-lg py-2 z-20 text-sm w-48" onMouseLeave={onClose}>
            <div className="px-4 py-2 truncate">
                <p className="font-bold truncate">{song.title}</p>
            </div>
            <hr className="my-1 border-gray-200 dark:border-neutral-700" />
            <button onClick={() => onShare(song)} className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-neutral-700 flex items-center gap-2">
                <Share2 size={16}/> Share
            </button>
            <div className="relative" onMouseEnter={() => setShowPlaylists(true)} onMouseLeave={() => setShowPlaylists(false)}>
                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-neutral-700 flex justify-between items-center">
                    <span>Add to Playlist</span>
                    <span>▶</span>
                </button>
                {showPlaylists && (
                    <div className="absolute left-full -top-2 bg-white dark:bg-neutral-800 rounded-md shadow-lg py-2 min-w-[150px]">
                        {userPlaylists.length > 0 ? userPlaylists.map(p => (
                            <button key={p.id} onClick={() => onAddToPlaylist(p.id, song)} className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-neutral-700 truncate">
                                {p.name}
                            </button>
                        )) : <p className="px-4 py-2 text-xs text-gray-500">No playlists yet.</p>}
                    </div>
                )}
            </div>
             {onRemoveFromPlaylist && (
                 <button onClick={() => onRemoveFromPlaylist(song.id)} className="w-full text-left px-4 py-2 text-red-500 hover:bg-gray-100 dark:hover:bg-neutral-700 flex items-center gap-2">
                    <Trash2 size={16}/> Remove from Playlist
                </button>
            )}
        </div>
    );
};

const SongItem = ({ song, onPlay, isPlaying, isActive, onLike, isLiked, onMenuToggle, activeSongMenu, userPlaylists, onAddToPlaylist, onShare, onViewChange, onPlayContext, onRemoveFromPlaylist }) => (
    <div className={`grid grid-cols-[auto,1fr,auto,auto,auto] items-center gap-4 p-2 rounded-md group transition-all duration-200 ${isActive ? 'bg-violet-100 dark:bg-violet-900/50' : 'hover:bg-gray-100 dark:hover:bg-neutral-800'}`}>
        <div className="flex items-center justify-center w-10 text-center relative cursor-pointer" onClick={onPlayContext}>
            <img src={song.coverArt} alt={song.title} className="w-12 h-12 rounded-md" onError={e=>{e.target.onerror=null;e.target.src='https://placehold.co/100x100/e0e0e0/333333?text=Error'}}/>
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100 transition-opacity">{isActive&&isPlaying?<Pause size={24} className="text-white"/>:<Play size={24} className="text-white"/>}</div>
        </div>
        <div className="min-w-0">
            <p className={`font-semibold truncate cursor-pointer ${isActive?'text-violet-600 dark:text-violet-400':'text-black dark:text-white'}`} onClick={onPlayContext}>{song.title}</p>
            <p className="text-sm text-gray-500 dark:text-neutral-400 truncate cursor-pointer hover:underline" onClick={() => onViewChange('artist', song.channelId)}>{song.artist}</p>
        </div>
        <button onClick={() => onLike(song)} className={`text-neutral-400 transition-colors ${isLiked ? 'text-violet-600' : 'opacity-0 group-hover:opacity-100'}`}><Heart fill={isLiked ? 'currentColor' : 'none'}/></button>
        <div className="relative">
            <button onMouseEnter={() => onMenuToggle(song.id)} className="text-neutral-400 transition-colors opacity-0 group-hover:opacity-100"><MoreVertical /></button>
            {activeSongMenu === song.id && <SongActionsMenu song={song} userPlaylists={userPlaylists} onAddToPlaylist={onAddToPlaylist} onClose={() => onMenuToggle(null)} onShare={onShare} onRemoveFromPlaylist={onRemoveFromPlaylist} />}
        </div>
        <span className="text-sm text-gray-500 dark:text-neutral-400 pr-4">{song.duration ? formatTime(song.duration) : '--:--'}</span>
    </div>
);

const Header=({user, onLogout, searchTerm, onSearchChange, onViewChange, onBack, onForward, canGoBack, canGoForward })=>{
    const [menuOpen, setMenuOpen] = useState(false);
    return(
        <header className="flex items-center justify-between p-4 bg-white dark:bg-neutral-900 sticky top-0 z-10 border-b border-gray-200 dark:border-neutral-800">
            <div className="flex gap-2">
                <button onClick={onBack} disabled={!canGoBack} className="bg-gray-100 dark:bg-neutral-800 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 transition disabled:opacity-50 disabled:cursor-not-allowed"><ChevronLeft/></button>
                <button onClick={onForward} disabled={!canGoForward} className="bg-gray-100 dark:bg-neutral-800 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 transition disabled:opacity-50 disabled:cursor-not-allowed"><ChevronRight/></button>
            </div>
            <div className="flex-1 flex justify-center"><SearchBar searchTerm={searchTerm} onSearchChange={onSearchChange}/></div>
            <div className="flex items-center gap-4">
                   {user ? (
                       <div className="relative">
                           <button onClick={() => setMenuOpen(!menuOpen)} onBlur={() => setTimeout(() => setMenuOpen(false), 200)} className="bg-gray-100 dark:bg-neutral-800 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 transition">
                                <User size={24}/>
                           </button>
                           {menuOpen && (
                               <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-neutral-800 rounded-md shadow-lg py-1 z-20">
                                   <button onClick={() => { onViewChange('profile'); setMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-700">Profile</button>
                                   <button onClick={() => { onViewChange('settings'); setMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-700">Settings</button>
                                   <hr className="border-gray-200 dark:border-neutral-700 my-1"/>
                                   <button onClick={() => { onLogout(); setMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-700">Logout</button>
                               </div>
                           )}
                       </div>
                   ) : ( <button className="text-gray-600 dark:text-neutral-300 hover:text-black dark:hover:text-white"><User size={24}/></button> )}
            </div>
        </header>
    );
};
const SearchBar=({searchTerm, onSearchChange})=>{
    return(
        <form onSubmit={e => e.preventDefault()} className="relative w-full max-w-md">
            <input 
                type="text" 
                value={searchTerm} 
                onChange={e=> onSearchChange(e.target.value)} 
                placeholder="Search for songs, artists, users..." 
                className="bg-gray-100 dark:bg-neutral-800 text-black dark:text-white placeholder-gray-500 dark:placeholder-neutral-400 rounded-full py-2 pl-10 pr-4 w-full focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-neutral-400" size={20}/>
        </form>
    )
};
const PlaceholderContent=({title})=>(<div className="flex items-center justify-center h-full text-gray-500 dark:text-neutral-500"><div className="text-center"><h2 className="text-2xl font-bold">{title}</h2><p>This section is under construction.</p></div></div>);

const MainContent = ({ ...props }) => {
    const { searchTerm, isLoading, searchResults, activeView, ...rest } = props;

    const renderContent=()=>{
        const songItemProps = { isPlaying: props.isPlaying, onLike: props.onLike, onMenuToggle: props.onMenuToggle, activeSongMenu: props.activeSongMenu, userPlaylists: props.userPlaylists, onAddToPlaylist: props.onAddToPlaylist, onShare: props.onShare, onViewChange: props.onViewChange };
        
        if (searchTerm.trim() && activeView !== 'users') {
            return isLoading ? <div className="text-center mt-8"><LoaderCircle className="animate-spin mx-auto text-violet-500" size={32}/></div> : (
                <div className="space-y-2"><h3 className="text-xl font-bold text-black dark:text-white mb-4 flex items-center gap-2"><Search size={24}/> Search Results</h3>{searchResults.map(song=>(<SongItem key={song.id} song={song} {...songItemProps} onPlayContext={() => props.onPlay(song, searchResults)} isActive={props.currentSong?.id===song.id} isLiked={props.likedSongs.some(s=>s.id===song.id)} />))}</div>
            );
        }

        switch(activeView){
            case 'home': return <HomeView {...rest} {...songItemProps} />;
            case 'browse': return <TrendingSection songs={props.trendingSongs} {...songItemProps} currentSong={props.currentSong} likedSongs={props.likedSongs} onPlay={props.onPlay}/>;
            case 'liked': return props.isLoadingLiked ? <div className="text-center mt-8"><LoaderCircle className="animate-spin mx-auto text-violet-500" size={32}/></div> :<LikedSongsSection songs={props.likedSongs} {...songItemProps} currentSong={props.currentSong} onPlay={props.onPlay} />;
            case 'playlists': return <PlaylistsView {...rest} />;
            case 'playlist': return <PlaylistView {...rest} {...songItemProps} onPlay={props.onPlay} />;
            case 'youtubePlaylist': return <YoutubePlaylistView {...rest} {...songItemProps} onPlay={props.onPlay} />;
            case 'artist': return <ArtistView {...rest} {...songItemProps} onPlay={props.onPlay} />;
            case 'profile': return <ProfileView user={props.user} likedSongs={props.likedSongs} userPlaylists={props.userPlaylists} />;
            case 'settings': return <SettingsView theme={props.theme} toggleTheme={props.toggleTheme} onLogout={props.onLogout} onClearRecentlyPlayed={props.onClearRecentlyPlayed} openConfirmation={props.openConfirmation}/>;
            case 'blend': return <BlendView {...rest} />;
            case 'users': return <UsersView {...props} />;
            case 'jamSessions': return <JamSessionView {...props} />;
            case 'aiRemix':
            case 'lightShow':
                return <CreativeStudio activeView={activeView} onViewChange={rest.onViewChange} currentSong={props.currentSong} isPlaying={props.isPlaying} showNotification={props.showNotification} />;
            default: return <PlaceholderContent title={activeView.charAt(0).toUpperCase()+activeView.slice(1)}/>
        }
    };
    return(<main className="flex-1 bg-white dark:bg-neutral-900 overflow-y-auto"><Header user={props.user} onLogout={()=>signOut(auth)} searchTerm={searchTerm} onSearchChange={props.onSearchChange} onViewChange={props.onViewChange} onBack={props.onBack} onForward={props.onForward} canGoBack={props.canGoBack} canGoForward={props.canGoForward} /><div className="p-6">{renderContent()}</div></main>)
};

const Player=({song,isPlaying,onPlayPause,onNext,onPrev,progress,duration,onSeek,onVolumeChange,volume,onToggleLyrics,isShuffle,toggleShuffle,repeatMode,cycleRepeatMode, onToggleQueue, isJamParticipant, onSeekCommit })=>(
    <footer className="bg-gray-50 dark:bg-black p-4 border-t border-gray-200 dark:border-neutral-800">
        <div className="grid grid-cols-3 items-center">
            <div className="flex items-center space-x-4 min-w-0">
                {song?(<><img src={song.coverArt} alt={song.title} className="w-14 h-14 rounded-md"/><div className="min-w-0"><p className="font-semibold text-black dark:text-white truncate">{song.title}</p><p className="text-sm text-gray-500 dark:text-neutral-400 truncate">{song.artist}</p></div></>):(<div className="flex items-center gap-4 text-sm text-gray-500 dark:text-neutral-400"><div className="w-14 h-14 bg-gray-200 dark:bg-neutral-800 rounded-md flex items-center justify-center"><Music size={24} className="text-gray-400 dark:text-neutral-500"/></div><div><p className="font-semibold">No song selected</p><p>Choose a song to play</p></div></div>)}
            </div>
            <div className="flex flex-col items-center space-y-2 w-full max-w-lg">
                <div className="flex items-center space-x-6">
                    <button onClick={toggleShuffle} disabled={isJamParticipant} className={`transition ${isShuffle ? 'text-violet-600' : 'text-gray-500 dark:text-neutral-400 hover:text-black dark:hover:text-white'} disabled:opacity-30 disabled:cursor-not-allowed`}><Shuffle size={20}/></button>
                    <button onClick={onPrev} className="text-gray-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition disabled:opacity-50" disabled={!song || isJamParticipant}><SkipBack/></button>
                    <button onClick={onPlayPause} className="bg-violet-600 text-white rounded-full p-3 hover:scale-105 transition shadow-lg disabled:opacity-50 disabled:bg-gray-400" disabled={!song}>{isPlaying ? <Pause size={24}/> : <Play size={24} className="translate-x-[2px]"/>}</button>
                    <button onClick={onNext} className="text-gray-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition disabled:opacity-50" disabled={!song || isJamParticipant}><SkipForward/></button>
                    <button onClick={cycleRepeatMode} disabled={isJamParticipant} className={`transition ${repeatMode !== 'off' ? 'text-violet-600' : 'text-gray-500 dark:text-neutral-400 hover:text-black dark:hover:text-white'} disabled:opacity-30 disabled:cursor-not-allowed`}>
                        {repeatMode === 'one' ? <Repeat1 size={20}/> : <Repeat size={20}/>}
                    </button>
                </div>
                <div className="flex items-center space-x-2 w-full">
                    <span className="text-xs text-gray-500 dark:text-neutral-400">{formatTime(progress)}</span>
                    <div className="flex-1"><Slider value={progress} max={duration} onChange={onSeek} onSeekCommit={onSeekCommit} step={1} disabled={false}/></div>
                    <span className="text-xs text-gray-500 dark:text-neutral-400">{formatTime(duration)}</span>
                </div>
            </div>
            <div className="flex items-center justify-end space-x-4">
                <button onClick={onToggleLyrics} className="text-gray-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition disabled:opacity-50" disabled={!song}><Mic2 size={20}/></button>
                <button onClick={onToggleQueue} className="text-gray-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition disabled:opacity-50" disabled={!song}><ListEnd size={20}/></button>
                <div className="flex items-center space-x-2 w-32">
                    <button onClick={()=>onVolumeChange(volume>0?0:0.5)} className="text-gray-500 dark:text-neutral-400 hover:text-black dark:hover:text-white">{volume>0?<Volume2 size={20}/>:<VolumeX size={20}/>}</button>
                    <div className="flex-1"><Slider value={volume} max={1} onChange={e=>onVolumeChange(parseFloat(e.target.value))} step={0.01}/></div>
                </div>
            </div>
        </div>
    </footer>
);

const ArtistView = ({ activeViewId, likedSongs, currentSong, ...props }) => {
    const [artist, setArtist] = useState(null);
    const [topTracks, setTopTracks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!activeViewId) return;
        if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") {
             setIsLoading(false);
             return;
        }

        const fetchArtistData = async () => {
            setIsLoading(true);
            try {
                const channelRes = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${activeViewId}&key=${YOUTUBE_API_KEY}`);
                const channelData = await channelRes.json();
                if (channelData.items.length > 0) {
                    setArtist(channelData.items[0].snippet);
                }

                const searchRes = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${activeViewId}&type=video&videoCategoryId=10&order=viewCount&maxResults=10&key=${YOUTUBE_API_KEY}`);
                const searchData = await searchRes.json();
                const videoIds = searchData.items.map(item => item.id.videoId).join(',');
                
                const detailsRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoIds}&key=${YOUTUBE_API_KEY}`);
                const detailsData = await detailsRes.json();
                const durationsMap = detailsData.items.reduce((acc, item) => {
                    acc[item.id] = parseDuration(item.contentDetails.duration);
                    return acc;
                }, {});

                const items = searchData.items.map(item => ({
                    id: item.id.videoId,
                    title: item.snippet.title,
                    artist: item.snippet.channelTitle,
                    channelId: item.snippet.channelId,
                    coverArt: item.snippet.thumbnails.high.url,
                    duration: durationsMap[item.id.videoId]
                }));
                setTopTracks(items);
            } catch (error) {
                console.error("Error fetching artist data:", error);
            }
            setIsLoading(false);
        };
        fetchArtistData();
    }, [activeViewId]);
    
    if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") return <ApiKeyMessage feature="Artist Pages" />;
    if (isLoading) return <div className="p-8 text-center"><LoaderCircle className="animate-spin mx-auto text-violet-500" size={32}/></div>;
    if (!artist) return <PlaceholderContent title="Artist not found" />;

    return (
        <div>
            <div className="flex items-center gap-6 mb-8">
                <img src={artist.thumbnails.high.url} alt={artist.title} className="w-32 h-32 rounded-full" />
                <div>
                    <h2 className="text-sm font-bold text-gray-500 dark:text-neutral-400">Artist</h2>
                    <h1 className="text-5xl font-bold text-black dark:text-white">{artist.title}</h1>
                </div>
            </div>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Popular</h2>
            <div className="space-y-2">
                {topTracks.map(track => <SongItem key={track.id} song={track} {...props} onPlayContext={() => props.onPlay(track, topTracks)} isLiked={likedSongs.some(s => s.id === track.id)} isActive={currentSong?.id === track.id} />)}
            </div>
        </div>
    );
};

const QueueView = ({ isOpen, onClose, queue, history, currentSong, onPlay }) => {
    if(!isOpen) return null;
    
    const currentQueueIndex = currentSong ? queue.findIndex(s => s.id === currentSong.id) : -1;
    const nextUp = currentQueueIndex !== -1 ? queue.slice(currentQueueIndex + 1) : queue;

    const QueueSongItem = ({ song, isCurrent }) => (
        <div className={`flex items-center gap-3 p-2 rounded-md ${isCurrent ? 'bg-violet-100 dark:bg-violet-900/50' : 'hover:bg-neutral-800'}`}>
            <img src={song.coverArt} className="w-10 h-10 rounded" alt={song.title} />
            <div className="flex-1 min-w-0">
                <p className={`font-semibold truncate ${isCurrent ? 'text-violet-600 dark:text-violet-400' : 'text-black dark:text-white'}`}>{song.title}</p>
                <p className="text-sm text-gray-500 dark:text-neutral-400 truncate">{song.artist}</p>
            </div>
            <button onClick={() => onPlay(song)}><Play size={20}/></button>
        </div>
    );
    
    return createPortal(
        <div className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white dark:bg-neutral-900 shadow-2xl z-40 transition-transform transform ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="flex flex-col h-full">
                <div className="p-4 border-b border-gray-200 dark:border-neutral-800 flex justify-between items-center">
                    <h2 className="text-xl font-bold">Queue</h2>
                    <button onClick={onClose}><X/></button>
                </div>
                <div className="overflow-y-auto p-4 space-y-6">
                    <div>
                        <h3 className="font-bold mb-2">Now Playing</h3>
                        {currentSong ? <QueueSongItem song={currentSong} isCurrent={true} /> : <p className="text-sm text-gray-500">Nothing is playing.</p>}
                    </div>
                    <div>
                        <h3 className="font-bold mb-2">Next Up</h3>
                        {nextUp.length > 0 ? nextUp.map(song => <QueueSongItem key={song.id} song={song} />) : <p className="text-sm text-gray-500">Queue is empty.</p>}
                    </div>
                     <div>
                        <h3 className="font-bold mb-2">Recently Played</h3>
                        {history.length > 0 ? history.map(song => <QueueSongItem key={`${song.id}-${Math.random()}`} song={song} />) : <p className="text-sm text-gray-500">No playback history.</p>}
                     </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

const PlaylistCard = ({ playlist, onViewChange }) => (
    <div onClick={() => onViewChange('youtubePlaylist', playlist.id)} className="bg-neutral-800 p-4 rounded-lg hover:bg-neutral-700 transition-colors cursor-pointer group">
        <img src={playlist.thumbnail} alt={playlist.title} className="w-full h-auto rounded-md mb-4 shadow-lg group-hover:scale-105 transition-transform" />
        <h3 className="font-bold text-white truncate">{playlist.title}</h3>
        <p className="text-sm text-neutral-400 truncate">{playlist.channelTitle}</p>
    </div>
);

const HomeView = ({ recentlyPlayed, youtubePlaylists, isLoadingYoutubePlaylists, teluguPlaylists, hindiPlaylists, punjabiPlaylists, isLoadingCategories, onViewChange, ...songItemProps }) => (
    <div className="space-y-8">
        <h1 className="text-3xl font-bold">Good Evening</h1>
        
        {recentlyPlayed.length > 0 && (
            <section>
                <h2 className="text-2xl font-bold mb-4">Recently Played</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {recentlyPlayed.map(song => (
                           <div key={song.id} onClick={() => songItemProps.onPlay(song, recentlyPlayed)} className="bg-neutral-800/50 p-3 rounded-lg flex items-center gap-4 hover:bg-neutral-700/70 transition-colors cursor-pointer group">
                                <img src={song.coverArt} className="w-16 h-16 rounded-md" alt={song.title} />
                                <p className="font-semibold flex-1">{song.title}</p>
                                <button className="bg-violet-600 text-white rounded-full p-3 opacity-0 group-hover:opacity-100 hover:scale-105 transition"><Play/></button>
                           </div>
                    ))}
                </div>
            </section>
        )}

        {YOUTUBE_API_KEY === "YOUR_API_KEY_HERE" ? <ApiKeyMessage feature="Playlist Recommendations" /> : (
            isLoadingCategories ? <div className="text-center mt-8"><LoaderCircle className="animate-spin mx-auto text-violet-500" size={32}/></div> : (
                <>
                    <section>
                        <h2 className="text-2xl font-bold mb-4">Top Hits</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            {youtubePlaylists.map(p => <PlaylistCard key={p.id} playlist={p} onViewChange={onViewChange}/>)}
                        </div>
                    </section>
                    <section>
                        <h2 className="text-2xl font-bold mb-4">Telugu Hits</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            {teluguPlaylists.map(p => <PlaylistCard key={p.id} playlist={p} onViewChange={onViewChange}/>)}
                        </div>
                    </section>
                    <section>
                        <h2 className="text-2xl font-bold mb-4">Hindi Hits</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            {hindiPlaylists.map(p => <PlaylistCard key={p.id} playlist={p} onViewChange={onViewChange}/>)}
                        </div>
                    </section>
                     <section>
                        <h2 className="text-2xl font-bold mb-4">Punjabi Hits</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            {punjabiPlaylists.map(p => <PlaylistCard key={p.id} playlist={p} onViewChange={onViewChange}/>)}
                        </div>
                    </section>
                </>
            )
        )}
    </div>
);

const TrendingSection = ({ songs, currentSong, likedSongs, ...props }) => {
    if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") {
        return <ApiKeyMessage feature="Trending Music" />;
    }
    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">Trending Music</h2>
            <div className="space-y-2">
                {songs.map(song => <SongItem key={song.id} song={song} {...props} onPlayContext={() => props.onPlay(song, songs)} isActive={currentSong?.id === song.id} isLiked={likedSongs.some(s => s.id === song.id)} />)}
            </div>
        </div>
    );
};

const LikedSongsSection = ({ songs, currentSong, ...props }) => (
      <div>
        <h2 className="text-3xl font-bold mb-6">Liked Songs</h2>
        {songs.length > 0 ? (
            <div className="space-y-2">
                {songs.map(song => <SongItem key={song.id} song={song} {...props} onPlayContext={() => props.onPlay(song, songs)} isActive={currentSong?.id === song.id} isLiked={true} />)}
            </div>
        ) : (
            <p className="text-neutral-400">You haven't liked any songs yet.</p>
        )}
    </div>
);

const PlaylistsView = ({ userPlaylists, onViewChange, openConfirmation, onDeletePlaylist }) => (
    <div>
        <h2 className="text-3xl font-bold mb-6">Your Playlists</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {userPlaylists.map(p => (
                <div key={p.id} className="bg-neutral-800 p-4 rounded-lg hover:bg-neutral-700 transition-colors group relative">
                    <div onClick={() => onViewChange('playlist', p.id)} className="cursor-pointer">
                        <div className="w-full h-auto aspect-square bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center rounded-md mb-4 shadow-lg">
                            <ListMusic size={48} />
                        </div>
                        <h3 className="font-bold text-white truncate">{p.name}</h3>
                         <div className="flex items-center gap-1 text-xs text-neutral-400 mt-1">
                            {p.isPublic ? <Unlock size={12} /> : <Lock size={12} />}
                            <span>{p.isPublic ? 'Public' : 'Private'}</span>
                        </div>
                    </div>
                    <button 
                        onClick={() => openConfirmation('Delete Playlist', `Are you sure you want to delete "${p.name}"? This cannot be undone.`, () => onDeletePlaylist(p.id))} 
                        className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-full text-neutral-300 hover:text-white hover:bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            ))}
        </div>
    </div>
);

const PlaylistView = ({ activeViewId, currentSong, likedSongs, onRemoveSongFromPlaylist, onUpdatePlaylistName, onTogglePlaylistPublic, ...props }) => {
    const [playlist, setPlaylist] = useState(null);
    const [songs, setSongs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditingName, setIsEditingName] = useState(false);
    const [editedName, setEditedName] = useState('');

    useEffect(() => {
        if (!activeViewId) return;
        setIsLoading(true);
        const unsubPlaylist = onSnapshot(doc(db, 'playlists', activeViewId), (doc) => {
            const data = { id: doc.id, ...doc.data() };
            setPlaylist(data);
            setEditedName(data.name || '');
        });
        const unsubSongs = onSnapshot(query(collection(db, 'playlists', activeViewId, 'songs'), orderBy('addedAt', 'desc')), (snapshot) => {
            setSongs(snapshot.docs.map(doc => doc.data()));
            setIsLoading(false);
        });

        return () => {
            unsubPlaylist();
            unsubSongs();
        };
    }, [activeViewId]);

    const handleNameSave = () => {
        if (editedName.trim() && editedName.trim() !== playlist.name) {
            onUpdatePlaylistName(activeViewId, editedName.trim());
        }
        setIsEditingName(false);
    };

    if (isLoading) return <div className="p-8 text-center"><LoaderCircle className="animate-spin mx-auto text-violet-500" size={32}/></div>;

    return (
        <div>
            <div className="flex items-center gap-4 mb-2">
                {isEditingName ? (
                    <input 
                        type="text" 
                        value={editedName} 
                        onChange={(e) => setEditedName(e.target.value)} 
                        onBlur={handleNameSave}
                        onKeyDown={(e) => e.key === 'Enter' && handleNameSave()}
                        className="text-3xl font-bold bg-transparent border-b-2 border-violet-500 focus:outline-none"
                        autoFocus
                    />
                ) : (
                    <h2 className="text-3xl font-bold">{playlist?.name}</h2>
                )}
                <button onClick={() => setIsEditingName(!isEditingName)} className="text-neutral-400 hover:text-white">
                    <Pencil size={20} />
                </button>
            </div>
             <button onClick={() => onTogglePlaylistPublic(activeViewId, !playlist?.isPublic)} className="flex items-center gap-2 text-sm text-neutral-400 hover:text-white mb-6">
                {playlist?.isPublic ? <Unlock size={14}/> : <Lock size={14}/>}
                <span>{playlist?.isPublic ? 'Make Private' : 'Make Public'}</span>
            </button>
            <div className="space-y-2">
                {songs.map(song => <SongItem key={song.id} song={song} {...props} onPlayContext={() => props.onPlay(song, songs)} onRemoveFromPlaylist={() => onRemoveSongFromPlaylist(activeViewId, song.id)} isActive={currentSong?.id === song.id} isLiked={likedSongs.some(s => s.id === song.id)} />)}
            </div>
        </div>
    );
};

const YoutubePlaylistView = ({ activeViewId, currentSong, likedSongs, ...props }) => {
    const [playlistInfo, setPlaylistInfo] = useState(null);
    const [songs, setSongs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!activeViewId) return;
        if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") {
             setIsLoading(false);
             return;
        }
        const fetchPlaylist = async () => {
            setIsLoading(true);
            try {
                const playlistRes = await fetch(`https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${activeViewId}&key=${YOUTUBE_API_KEY}`);
                const playlistData = await playlistRes.json();
                setPlaylistInfo(playlistData.items[0].snippet);

                const itemsRes = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${activeViewId}&maxResults=50&key=${YOUTUBE_API_KEY}`);
                const itemsData = await itemsRes.json();
                
                const videoIds = itemsData.items.map(item => item.snippet.resourceId.videoId).join(',');
                const detailsRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoIds}&key=${YOUTUBE_API_KEY}`);
                const detailsData = await detailsRes.json();
                const durationsMap = detailsData.items.reduce((acc, item) => {
                    acc[item.id] = parseDuration(item.contentDetails.duration);
                    return acc;
                }, {});

                setSongs(itemsData.items.map(item => ({
                    id: item.snippet.resourceId.videoId,
                    title: item.snippet.title,
                    artist: item.snippet.videoOwnerChannelTitle,
                    channelId: item.snippet.videoOwnerChannelId,
                    coverArt: item.snippet.thumbnails.high?.url || 'https://placehold.co/100x100',
                    duration: durationsMap[item.snippet.resourceId.videoId],
                })));
            } catch(e) { console.error(e) }
            setIsLoading(false);
        };
        fetchPlaylist();
    }, [activeViewId]);

    if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") return <ApiKeyMessage feature="YouTube Playlists" />;
    if (isLoading) return <div className="p-8 text-center"><LoaderCircle className="animate-spin mx-auto text-violet-500" size={32}/></div>;

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">{playlistInfo?.title}</h2>
            <div className="space-y-2">
                {songs.map(song => <SongItem key={song.id} song={song} {...props} onPlayContext={() => props.onPlay(song, songs)} isActive={currentSong?.id === song.id} isLiked={likedSongs.some(s => s.id === song.id)} />)}
            </div>
        </div>
    );
};

const ProfileView = ({ user, likedSongs, userPlaylists }) => (
    <div className="space-y-8">
        <div className="flex items-center gap-6">
            <div className="w-24 h-24 bg-neutral-700 rounded-full flex items-center justify-center">
                <User size={48} className="text-neutral-400" />
            </div>
            <div>
                <h2 className="text-sm font-bold text-neutral-400">PROFILE</h2>
                <h1 className="text-5xl font-bold">{user.email}</h1>
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="bg-neutral-800/50 p-4 rounded-lg">
                <h3 className="font-bold text-lg mb-2">Stats</h3>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Heart size={20} className="text-violet-400" />
                        <span>{likedSongs.length} Liked Songs</span>
                    </div>
                     <div className="flex items-center gap-2">
                        <ListMusic size={20} className="text-violet-400" />
                        <span>{userPlaylists.length} Playlists</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const SettingsView = ({ theme, toggleTheme, onLogout, onClearRecentlyPlayed, openConfirmation }) => (
    <div className="space-y-8">
        <h2 className="text-3xl font-bold">Settings</h2>
        
        <div className="bg-neutral-800/50 p-4 rounded-lg">
             <h3 className="font-bold text-lg mb-4 border-b border-neutral-700 pb-2">Appearance</h3>
             <div className="flex items-center justify-between">
                <span className="font-semibold">Theme</span>
                <button onClick={toggleTheme} className="flex items-center gap-2 p-2 rounded-full bg-neutral-700">
                    <Sun size={18} className={theme === 'light' ? 'text-yellow-400' : 'text-neutral-500'}/>
                    <Moon size={18} className={theme === 'dark' ? 'text-blue-400' : 'text-neutral-500'}/>
                </button>
            </div>
        </div>

        <div className="bg-neutral-800/50 p-4 rounded-lg">
            <h3 className="font-bold text-lg mb-4 border-b border-neutral-700 pb-2">Data</h3>
            <button onClick={() => openConfirmation('Clear History', 'Are you sure you want to clear your "Recently Played" history?', onClearRecentlyPlayed)} className="w-full text-left flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors">
                <Trash2 size={18} />
                <span>Clear "Recently Played" History</span>
            </button>
        </div>

        <div className="bg-neutral-800/50 p-4 rounded-lg">
            <h3 className="font-bold text-lg mb-4 border-b border-neutral-700 pb-2">Account</h3>
            <button onClick={onLogout} className="w-full text-left flex items-center gap-2 hover:text-neutral-300 transition-colors">
                <LogOut size={18} />
                <span>Log Out</span>
            </button>
        </div>
    </div>
);

// New Views for Blend and Users
const UsersView = ({ user, friends = [], onAddFriend, onRemoveFriend, onSearchChange, searchTerm, userSearchResults = [], allUsers = [], showNotification }) => {
    const isSearching = searchTerm.trim().length > 0;
    const displayUsers = isSearching ? userSearchResults : allUsers;
    const usersToAdd = displayUsers.filter(u => !friends.some(f => f.id === u.id));

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">Users & Friends</h2>
            <p className="text-neutral-400 mb-6">Use the search bar in the header to find other users by their email.</p>
            
            <div className="mb-8">
                <h3 className="font-bold mb-2">Your Friends</h3>
                {friends.length > 0 ? (
                    friends.map(friend => (
                        <div key={friend.id} className="flex items-center justify-between p-2 bg-neutral-800/50 rounded-lg mb-2">
                            <span>{friend.email}</span>
                            <button onClick={() => onRemoveFriend(friend.id)} className="text-red-500 text-sm">Remove</button>
                        </div>
                    ))
                ) : (
                    <p className="text-neutral-400">You haven't added any friends yet.</p>
                )}
            </div>

            <div>
                <h3 className="font-bold mb-2">{isSearching ? 'Search Results' : 'Other Users'}</h3>
                {usersToAdd.length > 0 ? (
                    usersToAdd.map(foundUser => (
                        <div key={foundUser.id} className="flex items-center justify-between p-2 bg-neutral-800/50 rounded-lg mb-2">
                            <span>{foundUser.email}</span>
                            <button onClick={() => onAddFriend(foundUser)} className="bg-violet-600 text-sm px-3 py-1 rounded-full">Add Friend</button>
                        </div>
                    ))
                ) : (
                     <p className="text-neutral-400">{isSearching ? "No users found matching your search." : "No other users to display."}</p>
                )}
            </div>
        </div>
    );
};

const BlendView = ({ friends, userPlaylists, onCreateBlendedPlaylist, showNotification }) => {
    const [selectedFriend, setSelectedFriend] = useState(null);
    const [friendPlaylists, setFriendPlaylists] = useState([]);
    const [mySelectedPlaylist, setMySelectedPlaylist] = useState('');
    const [friendSelectedPlaylist, setFriendSelectedPlaylist] = useState('');
    const [isLoadingFriendPlaylists, setIsLoadingFriendPlaylists] = useState(false);

    const handleFriendSelect = async (friendId) => {
        if (!friendId) {
            setSelectedFriend(null);
            setFriendPlaylists([]);
            return;
        }
        setSelectedFriend(friends.find(f => f.id === friendId));
        setIsLoadingFriendPlaylists(true);
        const q = query(collection(db, 'playlists'), where('ownerId', '==', friendId), where('isPublic', '==', true));
        const snapshot = await getDocs(q);
        setFriendPlaylists(snapshot.docs.map(d => ({id: d.id, ...d.data()})));
        setIsLoadingFriendPlaylists(false);
    };

    const handleBlend = async () => {
        if (!mySelectedPlaylist || !friendSelectedPlaylist) {
            showNotification("Please select a playlist from both yourself and your friend.");
            return;
        }

        const mySongsSnap = await getDocs(collection(db, 'playlists', mySelectedPlaylist, 'songs'));
        const friendSongsSnap = await getDocs(collection(db, 'playlists', friendSelectedPlaylist, 'songs'));

        const mySongs = mySongsSnap.docs.map(d => d.data());
        const friendSongs = friendSongsSnap.docs.map(d => d.data());
        
        const combined = [...mySongs, ...friendSongs];
        const uniqueSongs = Array.from(new Map(combined.map(s => [s.id, s])).values());
        
        const myPlaylistName = userPlaylists.find(p => p.id === mySelectedPlaylist)?.name;
        const friendPlaylistName = friendPlaylists.find(p => p.id === friendSelectedPlaylist)?.name;
        
        onCreateBlendedPlaylist(`Blend: ${myPlaylistName} & ${friendPlaylistName}`, uniqueSongs);
        showNotification("Blended playlist created!");
    };

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">Create a Blend</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Column 1: Selections */}
                <div className="space-y-4">
                    <div>
                        <label className="block font-semibold mb-2">1. Choose a friend</label>
                        <select onChange={(e) => handleFriendSelect(e.target.value)} className="w-full p-2 bg-neutral-800 rounded-md">
                            <option value="">Select a friend...</option>
                            {friends.map(friend => <option key={friend.id} value={friend.id}>{friend.email}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="block font-semibold mb-2">2. Choose one of your playlists</label>
                         <select disabled={!selectedFriend} onChange={e => setMySelectedPlaylist(e.target.value)} className="w-full p-2 bg-neutral-800 rounded-md disabled:opacity-50">
                             <option value="">Select your playlist...</option>
                            {userPlaylists.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                         </select>
                    </div>

                    <div>
                        <label className="block font-semibold mb-2">3. Choose one of their public playlists</label>
                        {isLoadingFriendPlaylists ? <p>Loading playlists...</p> : (
                            <select disabled={!selectedFriend} onChange={e => setFriendSelectedPlaylist(e.target.value)} className="w-full p-2 bg-neutral-800 rounded-md disabled:opacity-50">
                                <option value="">Select friend's playlist...</option>
                                {friendPlaylists.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                        )}
                    </div>
                     <button onClick={handleBlend} disabled={!mySelectedPlaylist || !friendSelectedPlaylist} className="w-full bg-violet-600 py-3 rounded-lg font-bold hover:bg-violet-700 disabled:bg-neutral-600 disabled:cursor-not-allowed">
                        Create Blend
                    </button>
                </div>
                {/* Column 2: Visual */}
                <div className="flex items-center justify-center bg-gradient-to-br from-violet-900/50 to-purple-900/50 rounded-lg p-8">
                     <div className="text-center">
                        <Users size={64} className="mx-auto mb-4 text-violet-300"/>
                        <h3 className="text-2xl font-bold">Blend Your Tastes</h3>
                        <p className="text-neutral-400 mt-2">Discover new music by combining playlists with your friends.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const JamSessionView = ({ jamSessions, onCreateSession, onOpenJoinModal }) => (
    <div>
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-bold">Jam Sessions</h2>
            <button onClick={onCreateSession} className="bg-violet-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-violet-700 transition-colors">
                Create Session
            </button>
        </div>
        <div className="space-y-4">
            {jamSessions.length > 0 ? jamSessions.map(session => (
                <div key={session.id} className="bg-neutral-800/50 p-4 rounded-lg flex justify-between items-center">
                    <div>
                        <h3 className="font-bold text-lg">{session.name}</h3>
                        <p className="text-sm text-neutral-400">Hosted by {session.hostEmail}</p>
                        <div className="flex gap-4 text-xs mt-1 text-neutral-300">
                           <span>Tempo: {session.tempo} BPM</span>
                           <span>Key: {session.key}</span>
                        </div>
                    </div>
                    <button onClick={() => onOpenJoinModal(session.id)} className="bg-violet-500 text-sm px-4 py-2 rounded-full hover:bg-violet-600">Join</button>
                </div>
            )) : (
                <p className="text-neutral-400 text-center py-8">No active jam sessions. Why not create one?</p>
            )}
        </div>
    </div>
);

const instruments = [
    { name: 'Guitar', icon: Guitar },
    { name: 'Vocals', icon: Mic },
    { name: 'Drums', icon: Drum },
    { name: 'Bass', icon: Music },
    { name: 'Keys', icon: Music },
    { name: 'Other', icon: Disc }
];

const JoinJamSessionModal = ({ isOpen, onClose, onConfirm, session }) => {
    const [instrument, setInstrument] = useState('Guitar');
    
    if (!isOpen || !session) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onConfirm(session.id, instrument);
    };

    return createPortal(
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-neutral-800 p-6 rounded-lg text-white max-w-sm w-full">
                <h2 className="text-xl font-bold mb-2">Join Jam Session</h2>
                <p className="text-neutral-300 mb-1">You are joining:</p>
                <h3 className="text-lg font-semibold mb-4">{session.name}</h3>
                <form onSubmit={handleSubmit}>
                    <label className="block text-sm font-semibold mb-1">Choose your instrument</label>
                    <select 
                        value={instrument} 
                        onChange={e => setInstrument(e.target.value)} 
                        className="w-full px-4 py-2 text-white bg-neutral-700 rounded-md mb-6"
                    >
                        {instruments.map(opt => <option key={opt.name} value={opt.name}>{opt.name}</option>)}
                    </select>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md hover:bg-neutral-700">Cancel</button>
                        <button type="submit" className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-md font-semibold">Join</button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

const CreateJamSessionModal = ({ isOpen, onClose, onCreate }) => {
    const [name, setName] = useState('');
    const [tempo, setTempo] = useState(120);
    const [key, setKey] = useState('C');
    const [isFriendsOnly, setIsFriendsOnly] = useState(false);
    
    if(!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if(name.trim()) {
            onCreate({ name: name.trim(), tempo, key, isFriendsOnly });
            setName('');
            setTempo(120);
            setKey('C');
            setIsFriendsOnly(false);
        }
    };
    
    const musicKeys = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];

    return createPortal(
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-neutral-800 p-6 rounded-lg text-white max-w-md w-full">
                <h2 className="text-xl font-bold mb-4">Create a New Jam Session</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Session Name" className="w-full px-4 py-2 text-white bg-neutral-700 rounded-md focus:outline-none focus:ring-2 focus:ring-violet-500" />
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-semibold mb-1">Tempo (BPM)</label>
                            <input type="number" value={tempo} onChange={e => setTempo(parseInt(e.target.value))} min="60" max="220" className="w-full px-4 py-2 text-white bg-neutral-700 rounded-md" />
                        </div>
                        <div className="flex-1">
                             <label className="block text-sm font-semibold mb-1">Key</label>
                            <select value={key} onChange={e => setKey(e.target.value)} className="w-full px-4 py-2 text-white bg-neutral-700 rounded-md">
                                {musicKeys.map(k => <option key={k} value={k}>{k}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="flex items-center justify-center space-x-2 my-2">
                        <input 
                            type="checkbox" 
                            id="friendsOnly" 
                            checked={isFriendsOnly} 
                            onChange={(e) => setIsFriendsOnly(e.target.checked)}
                            className="h-4 w-4 rounded text-violet-600 focus:ring-violet-500"
                        />
                        <label htmlFor="friendsOnly" className="text-sm font-semibold">Friends-only session</label>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md hover:bg-neutral-700">Cancel</button>
                        <button type="submit" className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-md font-semibold">Create</button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

const AddSongToJamModal = ({ isOpen, onClose, onSelectSong, onSearch, searchResults, isLoading, searchTerm, onSearchChange }) => {
    const searchTimeoutRef = useRef(null);

    const handleSearchChange = (e) => {
        const term = e.target.value;
        onSearchChange(term);
        
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            onSearch(term);
        }, 300);
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[60]">
            <div className="bg-neutral-800 p-6 rounded-lg text-white max-w-lg w-full h-[70vh] flex flex-col">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Add a Song to the Jam</h2>
                    <button onClick={onClose}><X /></button>
                </div>
                <div className="relative mb-4">
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        placeholder="Search for songs..."
                        className="w-full bg-neutral-700 rounded-full py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={20} />
                </div>
                <div className="flex-1 overflow-y-auto space-y-2">
                    {isLoading && <div className="text-center p-4"><LoaderCircle className="animate-spin mx-auto text-violet-500" /></div>}
                    {!isLoading && searchResults.map(song => (
                        <div key={song.id} onClick={() => onSelectSong(song)} className="flex items-center gap-4 p-2 rounded-md hover:bg-neutral-700 cursor-pointer">
                            <img src={song.coverArt} alt={song.title} className="w-10 h-10 rounded-md" />
                            <div className="min-w-0">
                                <p className="font-semibold truncate">{song.title}</p>
                                <p className="text-sm text-neutral-400 truncate">{song.artist}</p>
                            </div>
                        </div>
                    ))}
                    {!isLoading && searchTerm && searchResults.length === 0 && <p className="text-center text-neutral-500 p-4">No results found.</p>}
                </div>
            </div>
        </div>,
        document.body
    );
};


const JamRoom = ({
    isOpen,
    onClose,
    session,
    participants,
    messages,
    user,
    onSendMessage,
    onSetInstrument,
    onUpdateMeta,
    onLeave,
    onEnd,
    queue,
    currentSong,
    onPlay,
    onAddSongClick,
  }) => {
    const [text, setText] = useState('');
    const [tempo, setTempo] = useState(session?.tempo || 120);
    const [keySig, setKeySig] = useState(session?.key || 'C');
    const isHost = user?.uid === session?.hostId;
    const chatEndRef = useRef(null);
    
    useEffect(() => {
      setTempo(session?.tempo || 120);
      setKeySig(session?.key || 'C');
    }, [session?.tempo, session?.key]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
    
    if (!isOpen || !session) return null;
    
    const musicKeys = ['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F'];

    const JamQueueSongItem = ({ song }) => (
        <div
          className={`flex items-center gap-3 p-2 rounded-md cursor-pointer hover:bg-neutral-800`}
          onClick={() => onPlay(song, queue)}
        >
          <img src={song.coverArt} className="w-8 h-8 rounded" alt={song.title} />
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate text-sm">{song.title}</p>
            <p className="text-xs text-neutral-400 truncate">{song.artist}</p>
          </div>
        </div>
      );
    
    return createPortal(
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex p-4">
        <div className="m-auto w-full max-w-7xl h-[90vh] bg-neutral-900 text-white rounded-lg overflow-hidden shadow-xl flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800 flex-shrink-0">
            <div>
              <h3 className="text-xl font-bold">{session.name}</h3>
              <p className="text-sm text-neutral-400">Host: {session.hostEmail}</p>
            </div>
            <div className="flex gap-2">
              {isHost ? (
                <button onClick={onEnd} className="bg-red-600 hover:bg-red-700 rounded px-3 py-1 text-sm">End Session</button>
              ) : (
                <button onClick={onLeave} className="bg-neutral-700 hover:bg-neutral-600 rounded px-3 py-1 text-sm">Leave</button>
              )}
              <button onClick={onClose} className="bg-neutral-800 hover:bg-neutral-700 rounded px-3 py-1 text-sm"><X size={16}/></button>
            </div>
          </div>
    
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 flex-1 min-h-0">
            <div className="md:col-span-1 flex flex-col gap-4">
                <div>
                    <h4 className="font-bold mb-2">Now Playing</h4>
                    {session.currentTrack ? (
                    <div className="bg-neutral-800/40 rounded p-3">
                        <img src={session.currentTrackCoverArt} alt={session.currentTrackTitle} className="w-full aspect-square rounded-md mb-3" />
                        <p className="font-bold truncate">{session.currentTrackTitle}</p>
                        <p className="text-sm text-neutral-400 truncate">{session.currentTrackArtist}</p>
                        <div className="mt-2">
                            <Slider 
                                value={session.currentTime || 0}
                                max={session.currentTrackDuration || 0}
                                disabled={true}
                            />
                            <div className="flex justify-between text-xs text-neutral-400 mt-1">
                                <span>{formatTime(session.currentTime)}</span>
                                <span>{formatTime(session.currentTrackDuration)}</span>
                            </div>
                        </div>
                    </div>
                    ) : (
                    <div className="bg-neutral-800/40 rounded p-3 text-center text-neutral-400 text-sm h-full flex items-center justify-center">
                        Select a song to start jamming!
                    </div>
                    )}
                </div>
                <div className="flex-1 flex flex-col min-h-0">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="font-bold">Up Next</h4>
                        <button onClick={onAddSongClick} className="text-neutral-400 hover:text-white">
                            <Plus size={20} />
                        </button>
                    </div>
                    <div className="flex-1 bg-neutral-800/40 rounded p-2 overflow-y-auto space-y-1">
                        {queue && queue.length > 0 ? (
                            queue.map(song => <JamQueueSongItem key={song.id} song={song} />)
                        ) : (
                            <p className="text-sm text-neutral-500 text-center p-4">Queue is empty.</p>
                        )}
                    </div>
                </div>
            </div>

            <div className="md:col-span-2 flex flex-col">
              <div className="flex items-center gap-4 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-400">Tempo</span>
                  {isHost ? (
                    <input type="number" min={60} max={220} value={tempo} onChange={e => setTempo(parseInt(e.target.value)||120)} className="w-20 bg-neutral-800 rounded px-2 py-1" />
                  ) : (
                    <span className="font-semibold text-lg">{session.tempo} BPM</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-400">Key</span>
                  {isHost ? (
                    <select value={keySig} onChange={e => setKeySig(e.target.value)} className="bg-neutral-800 rounded px-2 py-1">
                      {musicKeys.map(k => <option key={k} value={k}>{k}</option>)}
                    </select>
                  ) : (
                    <span className="font-semibold text-lg">{session.key}</span>
                  )}
                </div>
                {isHost && (
                  <button onClick={() => onUpdateMeta({ tempo, key: keySig })} className="bg-violet-600 hover:bg-violet-700 rounded px-3 py-1 text-sm">Update</button>
                )}
              </div>
    
              <div className="flex-1 bg-neutral-800/40 rounded p-3 overflow-y-auto space-y-2">
                {messages.map(m => (
                  <div key={m.id} className="text-sm">
                    <span className="text-violet-300 font-semibold">{m.senderEmail}</span>
                    <span className="text-neutral-400">:</span>
                    <span className="ml-2">{m.text}</span>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (t) { onSendMessage(t); setText(''); } }}>
                <input value={text} onChange={e => setText(e.target.value)} placeholder="Type a message..." className="flex-1 bg-neutral-800 rounded px-3 py-2" />
                <button type="submit" className="bg-violet-600 hover:bg-violet-700 px-4 rounded font-semibold flex items-center gap-2"><Send size={16}/>Send</button>
              </form>
            </div>
    
            <div className="md:col-span-1 overflow-y-auto">
              <h4 className="font-bold mb-2">Participants ({participants.length})</h4>
              <div className="space-y-2">
                {participants.map(p => (
                  <div key={p.id} className="flex items-center justify-between bg-neutral-800/40 rounded px-3 py-2">
                    <div>
                      <p className="font-semibold text-sm">{p.email}</p>
                      <p className="text-xs text-neutral-400">{p.instrument}</p>
                    </div>
                    {p.id === user.uid && (
                      <select className="bg-neutral-800 rounded px-2 py-1 text-sm" value={p.instrument||'Guitar'} onChange={e => onSetInstrument(e.target.value)}>
                        {instruments.map(opt => <option key={opt.name} value={opt.name}>{opt.name}</option>)}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  const CreativeStudio = ({ activeView, onViewChange, currentSong, isPlaying, showNotification }) => {
    const [tab, setTab] = useState(activeView === 'aiRemix' ? 'remix' : 'light');
    
    useEffect(() => {
        setTab(activeView === 'aiRemix' ? 'remix' : 'light');
    }, [activeView]);

    return (
        <>
            <div className="flex items-center justify-center mb-6 border-b border-neutral-800">
                <button onClick={() => { setTab("remix"); onViewChange('aiRemix'); }} className={`px-4 py-2 font-semibold transition-colors ${tab === "remix" ? "border-b-2 border-violet-500 text-white" : "text-neutral-400 hover:text-white"}`}>AI Remix</button>
                <button onClick={() => { setTab("light"); onViewChange('lightShow'); }} className={`px-4 py-2 font-semibold transition-colors ${tab === "light" ? "border-b-2 border-violet-500 text-white" : "text-neutral-400 hover:text-white"}`}>Light Show</button>
            </div>

            {tab === 'remix' ? <RemixView currentSong={currentSong} showNotification={showNotification} /> : <LightShowView isPlaying={isPlaying} currentSong={currentSong}/>}
        </>
    );
};

const RemixView = ({ currentSong, showNotification }) => {
    const [isRemixing, setIsRemixing] = useState(false);
    const [genre, setGenre] = useState('lofi');
    const [tempo, setTempo] = useState(1);
  
    const handleRemix = () => {
      if (!currentSong) {
        showNotification("Please select a song to remix first.");
        return;
      }
      setIsRemixing(true);
      showNotification(`Simulating AI Remix of "${currentSong.title}" into a ${genre} version...`);
      // In a real app, you would send currentSong.id to your backend
      // which then downloads the audio, processes it, and returns a new audio URL.
      setTimeout(() => {
        setIsRemixing(false);
        showNotification("Remix generated! (Simulation)");
      }, 4000);
    };
  
    return (
      <div className="space-y-8">
        <h2 className="text-3xl font-bold">AI Remix Studio</h2>
        {currentSong ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-1">
              <img src={currentSong.coverArt} alt={currentSong.title} className="w-full aspect-square rounded-lg shadow-lg" />
              <h3 className="text-xl font-bold mt-4">{currentSong.title}</h3>
              <p className="text-neutral-400">{currentSong.artist}</p>
            </div>
            <div className="md:col-span-2 bg-neutral-800/50 p-6 rounded-lg">
              <h3 className="text-2xl font-bold mb-6">Remix Controls</h3>
              <div className="space-y-6">
                <div>
                  <label className="block font-semibold mb-2">Genre</label>
                  <div className="flex gap-2 flex-wrap">
                    {['Lo-fi', 'EDM', 'Cinematic', 'Acoustic', 'Synthwave'].map(g => (
                      <button key={g} onClick={() => setGenre(g.toLowerCase())} className={`px-4 py-2 rounded-full font-semibold transition-colors ${genre === g.toLowerCase() ? 'bg-violet-600 text-white' : 'bg-neutral-700 hover:bg-neutral-600'}`}>
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-2">Tempo: {tempo.toFixed(1)}x</label>
                  <Slider value={tempo} min={0.5} max={1.5} step={0.1} onChange={(e) => setTempo(parseFloat(e.target.value))} />
                </div>
                 <button onClick={handleRemix} disabled={isRemixing} className="w-full bg-violet-600 py-3 rounded-lg font-bold hover:bg-violet-700 disabled:bg-neutral-600 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                    {isRemixing ? <><LoaderCircle className="animate-spin" /> Remixing...</> : 'Generate Remix'}
                 </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-20 bg-neutral-800/50 rounded-lg">
            <Music size={48} className="mx-auto text-neutral-500 mb-4" />
            <h3 className="text-2xl font-bold">No Song Selected</h3>
            <p className="text-neutral-400">Play a song from the library to get started.</p>
          </div>
        )}
      </div>
    );
  };
  
const LightShowView = ({ isPlaying, currentSong }) => {
    const canvasRef = useRef(null);
  
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let animationFrameId;
    
        const resizeCanvas = () => {
            if(canvas.parentElement) {
                canvas.width = canvas.parentElement.clientWidth;
                canvas.height = canvas.parentElement.clientHeight;
            }
        };
    
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        let t = 0;
        const draw = () => {
            t += isPlaying ? 0.02 : 0.005;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = `hsla(260, 100%, ${5 + Math.sin(t) * 5}%, 1)`;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const barCount = 64;
            const barWidth = canvas.width / barCount;
            
            for (let i = 0; i < barCount; i++) {
                const amp = (Math.sin(i * 0.2 + t) + 1) / 2;
                const barHeight = amp * canvas.height * 0.7;
                const hue = (i * 5 + t * 50) % 360;
                ctx.fillStyle = `hsl(${hue}, 80%, 50%)`;
                ctx.fillRect(i * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);
            }
    
            animationFrameId = requestAnimationFrame(draw);
        };
    
        draw();
    
        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', resizeCanvas);
        };
    }, [isPlaying]);
  
    return (
      <div className="h-full flex flex-col">
          <h2 className="text-3xl font-bold mb-4">Light Show</h2>
          <div className="bg-black/50 p-4 rounded-lg mb-4 text-center text-sm text-yellow-300 border border-yellow-700/50">
            <p><span className="font-bold">Note:</span> This is a visual demonstration. Due to browser security, web pages cannot analyze audio from embedded YouTube videos. The animation will sync with the play/pause state of the main player.</p>
          </div>
          <div className="flex-1 bg-black rounded-lg relative overflow-hidden">
             <canvas ref={canvasRef} className="w-full h-full" />
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                {currentSong ? (
                    <div className="text-center bg-black/50 p-6 rounded-lg backdrop-blur-sm">
                        <img src={currentSong.coverArt} alt={currentSong.title} className="w-24 h-24 rounded-md mx-auto mb-4 shadow-lg"/>
                        <h3 className="text-2xl font-bold">{currentSong.title}</h3>
                        <p className="text-neutral-300">{currentSong.artist}</p>
                    </div>
                ) : (
                    <div className="text-center bg-black/50 p-4 rounded-lg">
                        <Music size={48} className="mx-auto text-neutral-400 mb-4" />
                        <p className="text-neutral-300">Play a song to start the light show.</p>
                    </div>
                )}
             </div>
          </div>
      </div>
    );
};

export default function App() {
    const [user, setUser] = useState(null);
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [activeView, setActiveView] = useState('home');
    const [activeViewId, setActiveViewId] = useState(null);
    const [currentSong, setCurrentSong] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [trendingSongs, setTrendingSongs] = useState([]);
    const [likedSongs, setLikedSongs] = useState([]);
    const [userPlaylists, setUserPlaylists] = useState([]);
    const [youtubePlaylists, setYoutubePlaylists] = useState([]);
    const [teluguPlaylists, setTeluguPlaylists] = useState([]);
    const [hindiPlaylists, setHindiPlaylists] = useState([]);
    const [punjabiPlaylists, setPunjabiPlaylists] = useState([]);
    const [recentlyPlayed, setRecentlyPlayed] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingTrending, setIsLoadingTrending] = useState(false);
    const [isLoadingLiked, setIsLoadingLiked] = useState(true);
    const [isLoadingYoutubePlaylists, setIsLoadingYoutubePlaylists] = useState(true);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(0.5);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [isCreatePlaylistModalOpen, setCreatePlaylistModalOpen] = useState(false);
    const [activeSongMenu, setActiveSongMenu] = useState(null);
    const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
    const [isLyricsViewOpen, setLyricsViewOpen] = useState(false);
    const [lyrics, setLyrics] = useState(null);
    const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
    const [lyricsError, setLyricsError] = useState(null);
    const [playQueue, setPlayQueue] = useState([]);
    const [shuffledQueue, setShuffledQueue] = useState([]);
    const [playHistory, setPlayHistory] = useState([]);
    const [isShuffle, setIsShuffle] = useState(false);
    const [repeatMode, setRepeatMode] = useState('off'); // 'off', 'all', 'one'
    const [isQueueVisible, setQueueVisible] = useState(false);
    const [notification, setNotification] = useState('');
    const [viewHistory, setViewHistory] = useState([{ view: 'home', id: null }]);
    const [historyIndex, setHistoryIndex] = useState(0);
    const [confirmation, setConfirmation] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });
    const [friends, setFriends] = useState([]);
    const [userSearchResults, setUserSearchResults] = useState([]);
    const [allUsers, setAllUsers] = useState([]);
    const [jamSessions, setJamSessions] = useState([]);
    const [isCreateJamSessionModalOpen, setCreateJamSessionModalOpen] = useState(false);
    const [joinSessionModal, setJoinSessionModal] = useState({ isOpen: false, sessionId: null });
    const [currentJamSession, setCurrentJamSession] = useState(null);
    const [currentSessionDoc, setCurrentSessionDoc] = useState(null);
    const [sessionParticipants, setSessionParticipants] = useState([]);
    const [sessionChatMessages, setSessionChatMessages] = useState([]);
    const [isJamParticipant, setIsJamParticipant] = useState(false);
    const [isAddSongToJamModalOpen, setAddSongToJamModalOpen] = useState(false);
    const [jamSongSearchTerm, setJamSongSearchTerm] = useState('');
    const [jamSessionQueue, setJamSessionQueue] = useState([]);
    const [isPlayerReady, setIsPlayerReady] = useState(false);

    const playerRef = useRef(null);
    const progressIntervalRef = useRef(null);
    const jamUnsubsRef = useRef({ session: null, participants: null, chat: null });

    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(theme);
        localStorage.setItem('theme', theme);
    }, [theme]);
    
     useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (u) => {
            if (u) {
                const userRef = doc(db, 'users', u.uid);
                const snap = await getDoc(userRef);
                if (!snap.exists()) {
                    await setDoc(userRef, {
                        email: u.email,
                        createdAt: Timestamp.now()
                    });
                }
                setUser(u);
            } else {
                try {
                    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                        await signInWithCustomToken(auth, __initial_auth_token);
                    } else {
                        await signInAnonymously(auth);
                    }
                } catch (error) {
                    console.error("Authentication Error:", error);
                    setUser(null);
                }
            }
            setIsAuthReady(true);
        });
        return () => unsub();
    }, []);
        
    useEffect(() => {    
        if(isAuthReady&&user){
            if(!playerRef.current){
                if(window.YT && window.YT.Player){
                    createPlayer();
                } else {
                    window.onYouTubeIframeAPIReady = createPlayer;
                }
            }
            fetchTrendingSongs();    
            fetchAllCategoryPlaylists();
        }
    }, [isAuthReady, user]);
    useEffect(() => {    
        if(user){
            // Liked Songs
            const likedQ=query(collection(db,'users',user.uid,'likedSongs'));
            const unsubLiked=onSnapshot(likedQ,s=>{
                setLikedSongs(s.docs.map(d=>d.data()));
                setIsLoadingLiked(false)
            }, err => { console.error("Error in likedSongs listener:", err); setIsLoadingLiked(false); });
            
            // Playlists
            const playlistsQ=query(collection(db,'playlists'),where('ownerId','==',user.uid));
            const unsubPlaylists=onSnapshot(playlistsQ,s=>{
                const playlists = s.docs.map(d=>({id:d.id,...d.data()}));
                playlists.sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));
                setUserPlaylists(playlists);
            }, err => console.error("Error in playlists listener:", err));

            // Friends
            const friendsQ = query(collection(db, 'users', user.uid, 'friends'));
            const unsubFriends = onSnapshot(friendsQ, snapshot => {
                setFriends(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data()})));
            }, err => console.error("Error in friends listener:", err));

            // Jam Sessions
            const jamSessionsQuery = query(collection(db, 'jamSessions'), where('ended', '==', false));
            const unsubJamSessions = onSnapshot(jamSessionsQuery, (snapshot) => {
                const sessions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                sessions.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
                setJamSessions(sessions);
            }, err => console.error("Error in jamSessions listener:", err));


            return()=> {
                unsubLiked();
                unsubPlaylists();
                unsubFriends();
                unsubJamSessions();
            }
        } else {
            setLikedSongs([]);
            setUserPlaylists([]);
            setFriends([]);
            setAllUsers([]);
            setJamSessions([]);
        }
    }, [user]);

    useEffect(() => { if(!window.YT){const t=document.createElement('script');t.src="https://www.youtube.com/iframe_api";document.head.appendChild(t)}}, []);
    
    useEffect(() => {
        if (!searchTerm.trim()) {
            setSearchResults([]);
             if(activeView === 'users') setUserSearchResults([]);
            return;
        }

        const delayDebounceFn = setTimeout(() => {
            if (activeView === 'users') {
                handleUserSearch(searchTerm);
            } else {
                handleSearch(searchTerm);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, activeView]);
    
    useEffect(() => {
        if (currentSong) {
            fetchLyrics(currentSong.artist, currentSong.title);
        } else {
            setLyrics(null);
        }
    }, [currentSong]);

     useEffect(() => {
        if (jamUnsubsRef.current.session) jamUnsubsRef.current.session();
        if (jamUnsubsRef.current.participants) jamUnsubsRef.current.participants();
        if (jamUnsubsRef.current.chat) jamUnsubsRef.current.chat();

        if (!currentJamSession || !user) {
            setCurrentSessionDoc(null);
            setSessionParticipants([]);
            setSessionChatMessages([]);
            setIsJamParticipant(false);
            setJamSessionQueue([]);
            setAddSongToJamModalOpen(false);
            return;
        }

        const sessionDocRef = doc(db, 'jamSessions', currentJamSession);
        
        jamUnsubsRef.current.session = onSnapshot(sessionDocRef, (snap) => {
            if (!snap.exists() || snap.data().ended) {
                setCurrentJamSession(null);
                showNotification("Jam session ended.");
                return;
            }
            const data = { id: snap.id, ...snap.data() };
            setCurrentSessionDoc(data);
            setJamSessionQueue(data.queue || []);
            setIsJamParticipant(true);

            if (playerRef.current && isPlayerReady && typeof playerRef.current.loadVideoById === 'function') {
                const youtubePlayer = playerRef.current;
                
                if (data.currentTrack && (currentSong?.id !== data.currentTrack)) {
                     const songFromSession = {
                        id: data.currentTrack,
                        title: data.currentTrackTitle || 'Unknown Title',
                        artist: data.currentTrackArtist || 'Unknown Artist',
                        coverArt: data.currentTrackCoverArt || 'https://placehold.co/100x100',
                        duration: data.currentTrackDuration || 0,
                        channelId: data.currentTrackChannelId || null
                    };
                    setCurrentSong(songFromSession);
                    youtubePlayer.loadVideoById(data.currentTrack);
                }

                if (data.isPlaying && youtubePlayer.getPlayerState() !== window.YT.PlayerState.PLAYING) {
                    const drift = (Date.now() - (data.lastSync?.toMillis() || Date.now())) / 1000;
                    let targetTime = (data.currentTime || 0) + drift + 0.1;
                    if (targetTime < 0) targetTime = 0;
                    
                    if (Math.abs(youtubePlayer.getCurrentTime() - targetTime) > 0.5) {
                        youtubePlayer.seekTo(targetTime, true);
                    }
                    youtubePlayer.playVideo();
                } else if (!data.isPlaying && youtubePlayer.getPlayerState() === window.YT.PlayerState.PLAYING) {
                    youtubePlayer.pauseVideo();
                }
            }
        });

        jamUnsubsRef.current.participants = onSnapshot(collection(db, 'jamSessions', currentJamSession, 'participants'), (snapshot) => {
            setSessionParticipants(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        jamUnsubsRef.current.chat = onSnapshot(query(collection(db, 'jamSessions', currentJamSession, 'chat'), orderBy('timestamp','asc')), (snapshot) => {
            setSessionChatMessages(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        return () => {
            if (jamUnsubsRef.current.session) jamUnsubsRef.current.session();
            if (jamUnsubsRef.current.participants) jamUnsubsRef.current.participants();
            if (jamUnsubsRef.current.chat) jamUnsubsRef.current.chat();
        };
    }, [currentJamSession, user, currentSong, isPlayerReady]);

    const fetchLyrics = async (artist, title) => {
        setIsLoadingLyrics(true);
        setLyrics(null);
        setLyricsError(null);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            controller.abort();
            setLyricsError("The lyrics request timed out.");
        }, 8000);
    
        try {
            const cleanedArtist = artist.replace(/\s*-\s*Topic|\s*VEVO|\s*Official/i, '').trim();
            let cleanedTitle = title.replace(/ *\([^)]*\) *| *\[[^\]]*\] */g, "").replace(/"/g, '').trim();
            const artistRegex = new RegExp(`^${cleanedArtist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*-\\s*`, 'i');
            cleanedTitle = cleanedTitle.replace(artistRegex, '').trim();
    
            const apiUrl = `http://localhost:3001/api/lyrics?artist=${encodeURIComponent(cleanedArtist)}&title=${encodeURIComponent(cleanedTitle)}`;
            
            const res = await fetch(apiUrl, { signal: controller.signal });
            clearTimeout(timeoutId);
    
            if (!res.ok) {
                 const errorData = await res.json().catch(() => ({}));
                 setLyricsError(errorData.error || "Lyrics not found.");
                return;
            }
            const data = await res.json();
            if (data.lyrics) {
                setLyrics(data.lyrics);
            } else {
                setLyricsError(data.error || "Lyrics not found.");
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                 console.error("Error fetching lyrics:", error);
                 setLyricsError("Could not connect to the lyrics server. Please ensure it's running.");
            }
        } finally {
            setIsLoadingLyrics(false);
        }
    };


    const createPlayer=()=>{playerRef.current=new window.YT.Player('youtube-player',{height:'0',width:'0',playerVars:{'autoplay':1, 'origin': window.location.origin },events:{'onReady':onPlayerReady,'onStateChange':onPlayerStateChange}})};
    
    const onPlayerReady = e => {
        e.target.setVolume(volume * 100);
        setIsPlayerReady(true);
    };

    const onPlayerStateChange=e=>{
        if(progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        if(e.data===window.YT.PlayerState.PLAYING){
            setIsPlaying(true);
            const currentYoutubeDuration = playerRef.current.getDuration();
            setDuration(currentYoutubeDuration);
            
            progressIntervalRef.current = setInterval(()=> {
                if(playerRef.current) {
                    setProgress(playerRef.current.getCurrentTime());
                }
            }, 500);

        } else {
            setIsPlaying(false);
            if(e.data===window.YT.PlayerState.ENDED) {
                handleNextSong();
            }
        }
    };

    const fetchTrendingSongs = async () => {
        if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") { setIsLoadingTrending(false); return; }
        setIsLoadingTrending(true);
        try {
            const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&chart=mostPopular&maxResults=25&regionCode=US&videoCategoryId=10&key=${YOUTUBE_API_KEY}`);
            if(!res.ok)throw new Error('Failed');const data=await res.json();const items=data.items.map(i=>({id:i.id,title:i.snippet.title,artist:i.snippet.channelTitle, channelId: i.snippet.channelId, coverArt:i.snippet.thumbnails.high.url,duration:parseDuration(i.contentDetails.duration)}));setTrendingSongs(items);
        } catch (error) { console.error(error); }
        setIsLoadingTrending(false);
    };

    const fetchCategoryPlaylists = async (query, setter) => {
        if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") return;
        try {
            const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=playlist&maxResults=6&key=${YOUTUBE_API_KEY}`);
            if(!res.ok) throw new Error(`Failed to fetch ${query}`);
            const data = await res.json();
            const items = data.items.map(item => ({
                id: item.id.playlistId,
                title: item.snippet.title,
                channelTitle: item.snippet.channelTitle,
                thumbnail: item.snippet.thumbnails.high.url,
            }));
            setter(items);
        } catch (error) {
            console.error(`Error fetching ${query}:`, error);
        }
    };
    
    const fetchAllCategoryPlaylists = async () => {
        if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") {
            setIsLoadingCategories(false);
            return;
        }
        setIsLoadingYoutubePlaylists(true);
        setIsLoadingCategories(true);
        await Promise.all([
            fetchCategoryPlaylists('top hits 2024 playlist', setYoutubePlaylists),
            fetchCategoryPlaylists('top telugu hits playlist', setTeluguPlaylists),
            fetchCategoryPlaylists('top hindi hits playlist', setHindiPlaylists),
            fetchCategoryPlaylists('top punjabi hits playlist', setPunjabiPlaylists),
        ]);
        setIsLoadingYoutubePlaylists(false);
        setIsLoadingCategories(false);
    };

    const handleSearch = async (query) => {
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }
        if (YOUTUBE_API_KEY === "YOUR_API_KEY_HERE") {
            setIsModalVisible(true);
            return;
        }
        setIsLoading(true);
        try {
            const searchRes = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=25&q=${encodeURIComponent(query)}&key=${YOUTUBE_API_KEY}&type=video&videoCategoryId=10`);
            if (!searchRes.ok) {
                const err = await searchRes.json();
                console.error(err);
                alert("API Error.");
                setIsLoading(false);
                return;
            }
            const searchData = await searchRes.json();
            if (!searchData.items || searchData.items.length === 0) {
                setSearchResults([]);
                setIsLoading(false);
                return;
            }
    
            const videoIds = searchData.items.map(item => item.id.videoId).join(',');
    
            const detailsRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoIds}&key=${YOUTUBE_API_KEY}`);
            const detailsData = await detailsRes.json();
            const durationsMap = detailsData.items.reduce((acc, item) => {
                acc[item.id] = parseDuration(item.contentDetails.duration);
                return acc;
            }, {});
    
            const items = searchData.items.map(item => ({
                id: item.id.videoId,
                title: item.snippet.title,
                artist: item.snippet.channelTitle,
                channelId: item.snippet.channelId,
                coverArt: item.snippet.thumbnails.high.url,
                duration: durationsMap[item.id.videoId] || 0
            }));
    
            setSearchResults(items);
        } catch (error) {
            console.error(error);
            alert("Search failed.");
        }
        setIsLoading(false);
    };

    const handleUserSearch = async (email) => {
        const lowerCaseEmail = email.toLowerCase();
        const q = query(
            collection(db, 'users'), 
            where('email', '>=', lowerCaseEmail),
            where('email', '<=', lowerCaseEmail + '\uf8ff'),
            limit(5)
        );
        const snapshot = await getDocs(q);
        const results = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(u => u.id !== user.uid);  
        setUserSearchResults(results);
    };
    
    const handleAddFriend = async (friendUser) => {
        if (!user || !friendUser) return;
        if (friends.some(f => f.id === friendUser.id)) {
            showNotification("You are already friends with this user.");
            return;
        }
        try {
            await setDoc(doc(db, 'users', user.uid, 'friends', friendUser.id), {
                email: friendUser.email
            });
            showNotification(`Added ${friendUser.email} as a friend.`);
        } catch (error) {
            console.error("Error adding friend: ", error);
        }
    };
    
    const handleRemoveFriend = async (friendId) => {
        if (!user || !friendId) return;
        try {
            await deleteDoc(doc(db, 'users', user.uid, 'friends', friendId));
            showNotification("Friend removed.");
        } catch (error) {
            console.error("Error removing friend: ", error);
        }
    };

    const handleViewChange = (view, id = null) => {
        setSearchTerm('');
        setActiveView(view);
        setActiveViewId(id);
        
        const newHistory = viewHistory.slice(0, historyIndex + 1);
        const newView = { view, id };
        newHistory.push(newView);
        setViewHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
    };
    
    const handleNavBack = () => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            const { view, id } = viewHistory[newIndex];
            setActiveView(view);
            setActiveViewId(id);
        }
    };

    const handleNavForward = () => {
        if (historyIndex < viewHistory.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            const { view, id } = viewHistory[newIndex];
            setActiveView(view);
            setActiveViewId(id);
        }
    };
    
    const handleSetQueue = (songList, startingSong) => {
        if (!isPlayerReady) return;
        const uniqueSongs = Array.from(new Map(songList.map(s => [s.id, s])).values());
        setPlayQueue(uniqueSongs);
        setShuffledQueue(shuffleArray([...uniqueSongs]));
        const start = startingSong || uniqueSongs[0];
        
        if (currentSong?.id !== start.id) {
            setCurrentSong(start);
            try {
                if(playerRef.current && playerRef.current.loadVideoById) {
                    playerRef.current.loadVideoById(start.id);
                }
            } catch (e) { console.error("YT Player Error:", e); }
            setRecentlyPlayed(prev => [start, ...prev.filter(s => s.id !== start.id)].slice(0, 10));
            setPlayHistory(prev => [start, ...prev.filter(s => s.id !== start.id)].slice(0, 20));
        } else {
            handlePlayPause();
        }
    };

    const handleSelectSong = async (song, songList) => {
        if (!isPlayerReady) {
            showNotification("Player is not ready yet.");
            return;
        };
        if (currentJamSession && user && currentSessionDoc) {
            let sessionQueue = currentSessionDoc.queue || [];
            if (!sessionQueue.some(s => s.id === song.id)) {
                sessionQueue.push(song);
            }

            try {
                await updateDoc(doc(db, "jamSessions", currentJamSession), {
                    currentTrack: song.id,
                    currentTrackTitle: song.title || "Unknown Title",
                    currentTrackArtist: song.artist || "Unknown Artist",
                    currentTrackCoverArt: song.coverArt || 'https://placehold.co/100x100',
                    currentTrackDuration: song.duration || 0,
                    currentTrackChannelId: song.channelId || null,
                    isPlaying: true,
                    currentTime: 0,
                    lastSync: serverTimestamp(),
                    queue: sessionQueue
                });
                showNotification(`Session playing: ${song.title}`);
            } catch (e) { console.error("Firestore update error:", e); }
            return;
        }

        if(songList) {
             handleSetQueue(songList, song);
        } else {
            if (currentSong?.id !== song.id) {
                setCurrentSong(song);
                try {
                    if(playerRef.current && playerRef.current.loadVideoById) {
                        playerRef.current.loadVideoById(song.id);
                    }
                } catch(e) { console.error("YT Player Error:", e); }
                setPlayHistory(prev => [song, ...prev.filter(s => s.id !== song.id)].slice(0, 20));
            } else {
                handlePlayPause();
            }
        }
    };
    
    const handlePlayPause = async () => {
        if (!currentSong || !playerRef.current || !isPlayerReady) return;

        if (currentJamSession && user && currentSessionDoc) {
            try {
                const currentYoutubeTime = playerRef.current.getCurrentTime();
                await updateDoc(doc(db, "jamSessions", currentJamSession), {
                    isPlaying: !currentSessionDoc.isPlaying,
                    currentTime: currentYoutubeTime,
                    lastSync: serverTimestamp(),
                });
            } catch(e) { console.error("Firestore update error:", e); }
            return;
        }
        
        try {
             if(isPlaying){playerRef.current.pauseVideo()}else{playerRef.current.playVideo()}
        } catch(e) { console.error("YT Player Error:", e); }
    };
    
    const handleNextSong = async () => {
        if (!isPlayerReady) return;
        if (currentJamSession && user && currentSessionDoc) {
             const sessionQueue = currentSessionDoc.queue || [];
             if (sessionQueue.length === 0) return;
     
             const currentIndex = sessionQueue.findIndex(s => s.id === currentSessionDoc.currentTrack);
             let nextIndex = currentIndex + 1;
     
             if (nextIndex >= sessionQueue.length) {
                 if (repeatMode === 'all') {
                     nextIndex = 0;
                 } else {
                     await updateDoc(doc(db, "jamSessions", currentJamSession), { isPlaying: false });
                     return;
                 }
             }
             handleSelectSong(sessionQueue[nextIndex]);
             return;
        }

        if (!currentSong) return;

        if(repeatMode === 'one') {
            try { playerRef.current.seekTo(0); } catch(e) { console.error("YT Player Error:", e); }
            return;
        }

        const currentQueue = isShuffle ? shuffledQueue : playQueue;
        const currentIndex = currentQueue.findIndex(s => s.id === currentSong.id);
        
        if (currentIndex !== -1) {
            let nextIndex = currentIndex + 1;
            if (nextIndex >= currentQueue.length) {
                if (repeatMode === 'all') {
                    nextIndex = 0;
                } else {
                    return;
                }
            }
            handleSelectSong(currentQueue[nextIndex]);
        }
    };

    const handlePrevSong = async () => {
        if (!isPlayerReady) return;
        if (currentJamSession && user && currentSessionDoc) {
            if (!currentSessionDoc.currentTrack) return;

            if (currentSessionDoc.currentTime > 3) {
                await updateDoc(doc(db, "jamSessions", currentJamSession), {
                    currentTime: 0,
                    lastSync: serverTimestamp()
                });
                return;
            }
            const sessionQueue = currentSessionDoc.queue || [];
            const currentIndex = sessionQueue.findIndex(s => s.id === currentSessionDoc.currentTrack);

            if (currentIndex > 0) {
                handleSelectSong(sessionQueue[currentIndex - 1]);
            }
            return;
        }

        if (!currentSong) return;

        if (progress > 3) {
            try { playerRef.current.seekTo(0); } catch(e) { console.error("YT Player Error:", e); }
            return;
        }

        const currentQueue = isShuffle ? shuffledQueue : playQueue;
        const currentIndex = currentQueue.findIndex(s => s.id === currentSong.id);

        if (currentIndex > 0) {
            handleSelectSong(currentQueue[currentIndex - 1]);
        }
    };

    const handleSeekChange = (e) => {
        const targetTime = parseFloat(e.target.value);
        setProgress(targetTime);
        if (!currentJamSession && playerRef.current) {
            try { playerRef.current.seekTo(targetTime, true); } catch(e) { console.error("YT Player Error:", e); }
        }
    };

    const handleSeekCommit = async (e) => {
        if (!isPlayerReady) return;
        const targetTime = parseFloat(e.target.value);
        if (currentJamSession && user && currentSessionDoc) {
            await updateDoc(doc(db, 'jamSessions', currentJamSession), {
                currentTime: targetTime,
                lastSync: serverTimestamp(),
            });
            if(!currentSessionDoc.isPlaying) {
                playerRef.current.seekTo(targetTime, true);
            }
            return;
        }
        
        setProgress(targetTime);
        if(playerRef.current) {
            try { playerRef.current.seekTo(targetTime, true); } catch(e) { console.error("YT Player Error:", e); }
        }
    };

    const handleVolumeChange=v=>{
        setVolume(v);
        if(playerRef.current && isPlayerReady) {
            try { playerRef.current.setVolume(v*100); } catch(e) { console.error("YT Player Error:", e); }
        }
    };

    const handleToggleLike=async(song)=>{if(!user)return;const ref=doc(db,'users',user.uid,'likedSongs',song.id);const isLiked=likedSongs.some(s=>s.id===song.id);try{if(isLiked){await deleteDoc(ref)}else{const data={id:song.id,title:song.title||"?",artist:song.artist||"?",coverArt:song.coverArt||"",duration:song.duration||0, channelId: song.channelId || null};await setDoc(ref,data)}}catch(error){console.error("Error toggling like:",error)}};

    const handleCreatePlaylist = async (name) => {
        if (!user) return;
        try {
            const newPlaylistRef = await addDoc(collection(db, 'playlists'), { name, ownerId: user.uid, createdAt: Timestamp.now(), isPublic: false });
            setCreatePlaylistModalOpen(false);
            handleViewChange('playlist', newPlaylistRef.id);
        } catch (error) { console.error("Error creating playlist:", error); }
    };

    const onCreateBlendedPlaylist = async (name, songs) => {
        if (!user) return;
        try {
            const newPlaylistRef = await addDoc(collection(db, 'playlists'), { name, ownerId: user.uid, createdAt: Timestamp.now(), isPublic: false });
            const songPromises = songs.map(song => {
                const songRef = doc(db, 'playlists', newPlaylistRef.id, 'songs', song.id);
                const songData = { id:song.id, title:song.title, artist:song.artist, coverArt:song.coverArt, duration:song.duration||null, channelId: song.channelId || null, addedAt: Timestamp.now() };
                return setDoc(songRef, songData);
            });
            await Promise.all(songPromises);
            handleViewChange('playlist', newPlaylistRef.id);
        } catch (error) {
            console.error("Error creating blended playlist:", error);
        }
    };
    
    const handleSongMenuToggle = (songId) => {
        setActiveSongMenu(currentId => (currentId === songId ? null : songId));
    };
    
    const handleAddSongToPlaylist = async (playlistId, song) => {
        if (!user) return;
        const songRef = doc(db, 'playlists', playlistId, 'songs', song.id);
        try {
            const docSnap = await getDoc(songRef);
            if (docSnap.exists()) {
                showNotification(`${song.title} is already in this playlist.`);
                return;
            }
            const songData = { id:song.id, title:song.title, artist:song.artist, coverArt:song.coverArt, duration:song.duration||null, channelId: song.channelId || null, addedAt: Timestamp.now() };
            await setDoc(songRef, songData);
            setActiveSongMenu(null);
            showNotification(`Added ${song.title} to playlist.`);
        } catch (error) { console.error("Error adding song to playlist:", error); }
    };

    const handleRemoveSongFromPlaylist = async (playlistId, songId) => {
        if (!user || !playlistId || !songId) return;
        const songRef = doc(db, 'playlists', playlistId, 'songs', songId);
        try {
            await deleteDoc(songRef);
            showNotification("Song removed from playlist.");
        } catch (error) {
            console.error("Error removing song from playlist:", error);
            showNotification("Failed to remove song.");
        }
    };

    const handleDeletePlaylist = async (playlistId) => {
        setConfirmation({ isOpen: false });
        if (!user) return;
        try {
            const songsQuery = query(collection(db, 'playlists', playlistId, 'songs'));
            const songDocs = await getDocs(songsQuery);
            const deletePromises = songDocs.docs.map(songDoc => deleteDoc(songDoc.ref));
            await Promise.all(deletePromises);

            const playlistRef = doc(db, 'playlists', playlistId);
            await deleteDoc(playlistRef);
            
            showNotification("Playlist deleted.");
            if (activeView === 'playlist' && activeViewId === playlistId) {
                handleViewChange('playlists');
            }
        } catch (error) {
            console.error("Error deleting playlist:", error);
            showNotification("Failed to delete playlist.");
        }
    };

    const handleUpdatePlaylistName = async (playlistId, newName) => {
        if (!user || !playlistId || !newName) return;
        const playlistRef = doc(db, 'playlists', playlistId);
        try {
            await updateDoc(playlistRef, { name: newName });
            showNotification("Playlist renamed.");
        } catch (error) {
            console.error("Error renaming playlist:", error);
            showNotification("Failed to rename playlist.");
        }
    };
    
    const handleTogglePlaylistPublic = async (playlistId, isPublic) => {
        const playlistRef = doc(db, 'playlists', playlistId);
        try {
            await updateDoc(playlistRef, { isPublic });
            showNotification(`Playlist is now ${isPublic ? 'public' : 'private'}.`);
        } catch (error) {
            console.error("Error updating playlist visibility:", error);
        }
    };

    const openConfirmation = (title, message, onConfirm) => {
        setConfirmation({ isOpen: true, title, message, onConfirm });
    };

    const showNotification = (message) => {
        setNotification(message);
        setTimeout(() => setNotification(''), 3000);
    };

    const handleShare = (song) => {
        const url = `https://www.youtube.com/watch?v=${song.id}`;
        navigator.clipboard.writeText(url).then(() => {
            showNotification(`Copied link for ${song.title}!`);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            showNotification('Failed to copy link.');
        });
        setActiveSongMenu(null);
    };

    const handleClearRecentlyPlayed = () => {
        setConfirmation({ isOpen: false });
        setRecentlyPlayed([]);
        showNotification("Cleared Recently Played history.");
    };

    const toggleShuffle = () => setIsShuffle(prev => !prev);
    const cycleRepeatMode = () => {
        setRepeatMode(prev => {
            if (prev === 'off') return 'all';
            if (prev === 'all') return 'one';
            return 'off';
        });
    };

    const handleCreateJamSession = async (sessionData) => {
        if (!user) return;
        try {
            const newSession = await addDoc(collection(db, 'jamSessions'), {
                ...sessionData,
                hostId: user.uid,
                hostEmail: user.email,
                createdAt: serverTimestamp(),
                ended: false,
                currentTrack: null,
                isPlaying: false,
                currentTime: 0,
                lastSync: serverTimestamp(),
                queue: [],
            });
            setCreateJamSessionModalOpen(false);
            handleJoinJamSession(newSession.id, 'Guitar');
        } catch (error) {
            console.error("Error creating jam session:", error);
            showNotification(`Failed to create session: ${error.message}`);
        }
    };
    
    const handleJoinJamSession = async (sessionId, instrument) => {
        if (!user) return;
        try {
            const sessionDoc = await getDoc(doc(db, 'jamSessions', sessionId));
            if (!sessionDoc.exists() || sessionDoc.data().ended) {
                 showNotification("Failed to join: Session not found or has ended.");
                 return;
            }
            const sessionData = sessionDoc.data();
            if (sessionData.isFriendsOnly) {
                const hostId = sessionData.hostId;
                if (hostId !== user.uid) {
                    const isMyFriend = friends.some(f => f.id === hostId);
                    const hostFriendRef = doc(db, 'users', hostId, 'friends', user.uid);
                    const hostFriendSnap = await getDoc(hostFriendRef);
                    if (!isMyFriend && !hostFriendSnap.exists()) {
                        showNotification("Failed to join: This is a friends-only session.");
                        return;
                    }
                }
            }
            
            const participantRef = doc(db, 'jamSessions', sessionId, 'participants', user.uid);
            await setDoc(participantRef, {
                email: user.email,
                instrument: instrument,
                joinedAt: serverTimestamp()
            }, { merge: true });

            setCurrentJamSession(sessionId);
            setJoinSessionModal({ isOpen: false, sessionId: null });
            showNotification("Joined jam session.");
        } catch (error) {
             console.error("Error joining session: ", error);
             showNotification(`Failed to join session: ${error.message}`);
        }
    };

    const handleLeaveSession = async () => {
        if (!user || !currentJamSession) return;
        try {
            if (currentSessionDoc && user.uid === currentSessionDoc.hostId) {
                const participantsQuery = query(collection(db, 'jamSessions', currentJamSession, 'participants'), orderBy('joinedAt', 'asc'));
                const participantsSnap = await getDocs(participantsQuery);
                const remainingParticipants = participantsSnap.docs.filter(p => p.id !== user.uid);
                
                const batch = writeBatch(db);
                if (remainingParticipants.length > 0) {
                    const newHost = remainingParticipants[0];
                    const sessionRef = doc(db, 'jamSessions', currentJamSession);
                    batch.update(sessionRef, {
                        hostId: newHost.id,
                        hostEmail: newHost.data().email
                    });
                    showNotification(`You left. ${newHost.data().email} is the new host.`);
                } else {
                    const sessionRef = doc(db, 'jamSessions', currentJamSession);
                    batch.update(sessionRef, { ended: true });
                    showNotification("Session ended as host left.");
                }
                 const participantRef = doc(db, 'jamSessions', currentJamSession, 'participants', user.uid);
                 batch.delete(participantRef);
                 await batch.commit();

            } else {
                await deleteDoc(doc(db, 'jamSessions', currentJamSession, 'participants', user.uid));
                showNotification("Left jam session.");
            }
        } catch (error) {
            console.error("Error leaving session:", error);
        } finally {
            setCurrentJamSession(null);
        }
    };
    
    const handleEndSession = async () => {
        if (!user || !currentJamSession) return;
        const sessionDoc = jamSessions.find(s => s.id === currentJamSession);
        if (user.uid !== sessionDoc?.hostId) {
            showNotification("Only the host can end the session.");
            return;
        }

        try {
            await updateDoc(doc(db, 'jamSessions', currentJamSession), { ended: true, updatedAt: serverTimestamp() });
        } catch (e) {
            console.error("End session failed:", e);
        }
    };
    
    const handleSendMessage = async (text) => {
        if (!user || !currentJamSession || !text.trim()) return;
        try {
            await addDoc(collection(db, 'jamSessions', currentJamSession, 'chat'), {
                senderId: user.uid,
                senderEmail: user.email,
                text,
                timestamp: serverTimestamp(),
            });
        } catch(error) {
            console.error("Chat send failed:", error);
            showNotification(`Failed to send message: ${error.message}`);
        }
    };
    
    const handleSetInstrument = async (instrument) => {
        if (!user || !currentJamSession) return;
        try {
            await updateDoc(doc(db, 'jamSessions', currentJamSession, 'participants', user.uid), { instrument });
        } catch (e) {
            console.error("Set instrument failed:", e);
            showNotification(`Failed to set instrument: ${e.message}`);
        }
    };

    const handleUpdateSessionMeta = async ({ tempo, key }) => {
        if (!user || !currentJamSession) return;
        const sessionDoc = jamSessions.find(s => s.id === currentJamSession);
        if(user.uid !== sessionDoc?.hostId) {
            showNotification("Only the host can update session metadata.");
            return;
        }
        
        try {
            await updateDoc(doc(db, 'jamSessions', currentJamSession), {
                tempo,
                key,
                updatedAt: serverTimestamp()
            });
            showNotification("Session updated.");
        } catch (e) {
            console.error("Update session failed:", e);
        }
    };

    const handleAddSongToJamQueue = async (song) => {
        if (!currentJamSession || !user || !currentSessionDoc || user.uid !== currentSessionDoc.hostId) {
            return;
        }

        const newQueue = [...jamSessionQueue];
        if (!newQueue.some(s => s.id === song.id)) {
            newQueue.push({
                id: song.id,
                title: song.title,
                artist: song.artist,
                coverArt: song.coverArt,
                duration: song.duration ?? null,
                channelId: song.channelId ?? null,
            });
            await updateDoc(doc(db, 'jamSessions', currentJamSession), {
                queue: newQueue
            });
            showNotification(`'${song.title}' added to the queue.`);
        } else {
            showNotification(`'${song.title}' is already in the queue.`);
        }
        setAddSongToJamModalOpen(false);
    };

    const handleSelectSongForJam = (song) => {
        handleSelectSong(song);
        setAddSongToJamModalOpen(false);
    };


    if (!isAuthReady) return <LoadingScreen />;
    if (!user) return <AuthPage />;
    
    return (
        <AppContext.Provider value={{ user, db, auth, likedSongs, userPlaylists, showNotification }}>
            <div className="bg-white dark:bg-black h-screen flex flex-col font-sans text-black dark:text-white">
                <div className="flex flex-1 overflow-hidden">
                    <Sidebar activeView={activeView} activeViewId={activeViewId} onViewChange={handleViewChange} userPlaylists={userPlaylists} onCreatePlaylist={() => setCreatePlaylistModalOpen(true)} />
                    <div className="flex flex-1 flex-col">
                        <MainContent 
                            activeView={activeView} 
                            activeViewId={activeViewId} 
                            onPlay={handleSelectSong} 
                            currentSong={currentSong} 
                            isPlaying={isPlaying} 
                            searchResults={searchTerm && activeView !== 'users' ? searchResults : []}
                            isLoading={isLoading} 
                            trendingSongs={trendingSongs} 
                            isLoadingTrending={isLoadingTrending} 
                            onLike={handleToggleLike} 
                            likedSongs={likedSongs} 
                            isLoadingLiked={isLoadingLiked} 
                            user={user} 
                            userPlaylists={userPlaylists}
                            onMenuToggle={handleSongMenuToggle}
                            activeSongMenu={activeSongMenu}
                            onAddToPlaylist={handleAddSongToPlaylist}
                            onCreatePlaylist={() => setCreatePlaylistModalOpen(true)}
                            onViewChange={handleViewChange}
                            onShare={handleShare}
                            youtubePlaylists={youtubePlaylists}
                            isLoadingYoutubePlaylists={isLoadingYoutubePlaylists}
                            searchTerm={searchTerm}
                            onSearchChange={setSearchTerm}
                            teluguPlaylists={teluguPlaylists}
                            hindiPlaylists={hindiPlaylists}
                            punjabiPlaylists={punjabiPlaylists}
                            isLoadingCategories={isLoadingCategories}
                            theme={theme}
                            toggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                            recentlyPlayed={recentlyPlayed}
                            onLogout={() => signOut(auth)}
                            onClearRecentlyPlayed={handleClearRecentlyPlayed}
                            onBack={handleNavBack}
                            onForward={handleNavForward}
                            canGoBack={historyIndex > 0}
                            canGoForward={historyIndex < viewHistory.length - 1}
                            openConfirmation={openConfirmation}
                            onDeletePlaylist={handleDeletePlaylist}
                            onRemoveSongFromPlaylist={handleRemoveSongFromPlaylist}
                            onUpdatePlaylistName={handleUpdatePlaylistName}
                            onTogglePlaylistPublic={handleTogglePlaylistPublic}
                            friends={friends}
                            onAddFriend={handleAddFriend}
                            onRemoveFriend={handleRemoveFriend}
                            userSearchResults={userSearchResults}
                            allUsers={allUsers}
                            showNotification={showNotification}
                            onCreateBlendedPlaylist={onCreateBlendedPlaylist}
                            jamSessions={jamSessions.filter(s => !s.ended)}
                            onCreateSession={() => setCreateJamSessionModalOpen(true)}
                            onOpenJoinModal={(sessionId) => setJoinSessionModal({ isOpen: true, sessionId })}
                        />
                    </div>
                </div>
                <Player 
                    song={currentSong} 
                    isPlaying={isPlaying}
                    onPlayPause={handlePlayPause}
                    onNext={handleNextSong}
                    onPrev={handlePrevSong}
                    progress={progress}
                    duration={duration}
                    onSeek={handleSeekChange}
                    onSeekCommit={handleSeekCommit}
                    onVolumeChange={handleVolumeChange}
                    volume={volume}
                    onToggleLyrics={() => setLyricsViewOpen(true)}
                    isShuffle={isShuffle}
                    toggleShuffle={toggleShuffle}
                    repeatMode={repeatMode}
                    cycleRepeatMode={cycleRepeatMode}
                    onToggleQueue={() => setQueueVisible(!isQueueVisible)}
                    isJamParticipant={isJamParticipant}
                />
                <ApiKeyModal isOpen={isModalVisible} onClose={()=>setIsModalVisible(false)} />
                <CreatePlaylistModal isOpen={isCreatePlaylistModalOpen} onClose={() => setCreatePlaylistModalOpen(false)} onCreate={handleCreatePlaylist} />
                <CreateJamSessionModal isOpen={isCreateJamSessionModalOpen} onClose={() => setCreateJamSessionModalOpen(false)} onCreate={handleCreateJamSession} />
                <JoinJamSessionModal 
                    isOpen={joinSessionModal.isOpen}
                    session={jamSessions.find(s => s.id === joinSessionModal.sessionId)}
                    onClose={() => setJoinSessionModal({ isOpen: false, sessionId: null })}
                    onConfirm={handleJoinJamSession}
                />
                <ConfirmationModal 
                    isOpen={confirmation.isOpen}
                    onClose={() => setConfirmation({ isOpen: false })}
                    onConfirm={confirmation.onConfirm}
                    title={confirmation.title}
                    message={confirmation.message}
                />
                {isLyricsViewOpen && currentSong && (
                    <LyricsView 
                        song={currentSong} 
                        progress={progress} 
                        lyrics={lyrics} 
                        isLoading={isLoadingLyrics}
                        onClose={() => setLyricsViewOpen(false)}
                        lyricsError={lyricsError}
                    />
                )}
                <div id="youtube-player" className="absolute -left-[9999px] top-0"></div>
                {notification && createPortal(<div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-neutral-800 text-white px-4 py-2 rounded-lg shadow-lg animate-fade-in-out">{notification}</div>, document.body)}
                <QueueView 
                    isOpen={isQueueVisible} 
                    onClose={() => setQueueVisible(false)}
                    queue={isShuffle ? shuffledQueue : playQueue}
                    history={playHistory}
                    currentSong={currentSong}
                    onPlay={(song) => handleSelectSong(song)}
                />
                 <AddSongToJamModal
                    isOpen={isAddSongToJamModalOpen && !!currentJamSession}
                    onClose={() => setAddSongToJamModalOpen(false)}
                    onSearch={handleSearch}
                    searchResults={searchResults}
                    isLoading={isLoading}
                    onSelectSong={handleSelectSongForJam}
                    searchTerm={jamSongSearchTerm}
                    onSearchChange={setJamSongSearchTerm}
                />
                 <JamRoom
                    isOpen={Boolean(currentJamSession)}
                    onClose={() => handleLeaveSession()}
                    session={currentSessionDoc}
                    participants={sessionParticipants}
                    messages={sessionChatMessages}
                    user={user}
                    onSendMessage={handleSendMessage}
                    onSetInstrument={handleSetInstrument}
                    onUpdateMeta={handleUpdateSessionMeta}
                    onLeave={handleLeaveSession}
                    onEnd={handleEndSession}
                    queue={jamSessionQueue}
                    currentSong={currentSong}
                    onPlay={handleSelectSong}
                    onAddSongClick={() => setAddSongToJamModalOpen(true)}
                />
            </div>
        </AppContext.Provider>
    );
}

