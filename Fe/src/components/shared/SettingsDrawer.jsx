// Migrated from: index.html lines 1814–1838, custom.js lines 288–360
// HTML->JSX conversion: class -> className, hooks for dark mode & rtl mode, drawer toggle state
import React, { useState } from 'react';
import { useThemeMode } from '../../hooks/useThemeMode';
import { useRtlMode } from '../../hooks/useRtlMode';

export function SettingsDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const { toggleTheme, buttonText: themeBtnText } = useThemeMode();
  const { toggleRtl, buttonText: rtlBtnText } = useRtlMode();

  return (
    <div className="overflow-hidden">
      <div className={`settings-btn-wrap slide-active ${isOpen ? 'active' : ''}`}>
        <div className="d-flex align-items-center">
          <button
            className="settings-button"
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label="Settings"
          >
            <i className="ti ti-settings"></i>
          </button>

          <div className="settings-box">
            {/* Start switch Area */}
            <div className="settings-btn rtl-btn">
              <button
                id="rtlToggleBtn"
                className="bg-transparent border-0 text-white"
                type="button"
                onClick={toggleRtl}
              >
                {rtlBtnText}
              </button>
            </div>
            {/* End switch Area */}

            {/* Start Dark Mode Area */}
            <button
              className="for-light-dark settings-btn mt-2"
              id="for-light-dark"
              type="button"
              onClick={toggleTheme}
            >
              {themeBtnText}
            </button>
            {/* End Dark Mode Area */}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsDrawer;
