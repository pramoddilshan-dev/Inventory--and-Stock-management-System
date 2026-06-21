import React from 'react';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="w-full py-6 px-8 border-t border-white/5 bg-slate-900/20 backdrop-blur-md mt-auto">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex flex-col items-center md:items-start">
                    <p className="text-[11px] font-black text-gray-500 uppercase tracking-[0.2em]">
                        &copy; {currentYear} The Anzwer IT Solutions. All Rights Reserved.
                    </p>
                </div>
                
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">System Operational</span>
                    </div>
                    <div className="text-[10px] font-bold text-purple-400/60 uppercase tracking-widest border border-purple-500/20 px-2 py-1 rounded">
                        v1.0.4-stable
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;