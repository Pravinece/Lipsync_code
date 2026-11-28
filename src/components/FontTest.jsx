import React from 'react';
import '../font.css';

const FontTest = () => {
  return (
    <div style={{ padding: '40px', backgroundColor: '#f5f5f5' }}>
      <h1 style={{ marginBottom: '30px' }}>Font Test - Neue Haas Grotesk</h1>
      
      <div style={{ fontFamily: 'Neue Haas Grotesk', fontWeight: 'bold', fontSize: '32px', marginBottom: '20px' }}>
        Bold (font-weight: bold) - The quick brown fox jumps over the lazy dog
      </div>
      
      <div style={{ fontFamily: 'Neue Haas Grotesk', fontWeight: '300', fontSize: '32px', marginBottom: '20px' }}>
        Light (font-weight: 300) - The quick brown fox jumps over the lazy dog
      </div>
      
      <div style={{ fontFamily: 'Neue Haas Grotesk', fontWeight: 'normal', fontSize: '32px', marginBottom: '20px' }}>
        Medium (font-weight: normal) - The quick brown fox jumps over the lazy dog
      </div>
      
      <div style={{ fontFamily: 'Neue Haas Grotesk', fontWeight: '500', fontSize: '32px', marginBottom: '20px' }}>
        Roman (font-weight: 500) - The quick brown fox jumps over the lazy dog
      </div>

    </div>
  );
};

export default FontTest;
