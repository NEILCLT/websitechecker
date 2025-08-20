const { test, expect, chromium } = require('@playwright/test');

test.describe('Website Availability Checker', () => {
  test('Check websites for unavailability messages with manual review', async () => {
    // Extended timeout for processing many websites
    test.setTimeout(3600000); // 1 hour timeout
    
    // Launch browser
    const browser = await chromium.launch({
      headless: false, // Keep visible to see what's happening
      slowMo: 500 // Slow down actions for visibility
    });
    
    const context = await browser.newContext({
      viewport: { width: 1200, height: 800 },
      ignoreHTTPSErrors: true,
      // Block tracking and reduce unnecessary requests
      extraHTTPHeaders: {
        'DNT': '1'  // Do Not Track header
      }
    });
    
    // Block tracking domains and Facebook pixels to prevent unnecessary tabs
    await context.route('**/*', (route) => {
      const url = route.request().url();
      
      // Block common tracking domains that cause tab clutter
      const trackingDomains = [
        'facebook.com/tr', 'fb.com', 'fbcdn.net',
        'google-analytics.com', 'googletagmanager.com',
        'doubleclick.net', 'googlesyndication.com',
        'analytics.js', 'gtag.js', 'ga.js',
        'criteo.com', 'adsystem.amazon.com',
        'amazon-adsystem.com', 'bidswitch.net',
        'adsrvr.org', 'rlcdn.com', 'rfihub.com',
        'clarity.ms', 'hotjar.com', 'fullstory.com'
      ];
      
      const isTracking = trackingDomains.some(domain => url.includes(domain));
      
      if (isTracking) {
        // Silently block tracking requests
        route.abort();
      } else {
        route.continue();
      }
    });
    
    const page = await context.newPage();
    await page.pause();
    // Only the 4 requested websites
    const websites = [
      { name: 'Party Foul', url: 'https://www.partyfoulsealer.com' },
        ];
    
    // More specific unavailability patterns to avoid false positives
    const unavailabilityPatterns = [
      // Very specific patterns that clearly indicate unavailability
      'this store is unavailable',
      'our store is unavailable', 
      'store is currently unavailable',
      'sorry, this store is currently unavailable',
      'this store does not exist',
      'store temporarily closed',
      'shop temporarily closed',
      'website temporarily unavailable',
      'site temporarily unavailable',
      'this website is for sale',
      'this domain is for sale',
      'domain name is for sale',
      'parked domain',
      'website coming soon',
      'site coming soon',
      'this website is coming soon',
      'this site is coming soon',
      'opening soon',
      'under construction',
      'website maintenance mode',
      'site maintenance mode', 
      'down for maintenance',
      'site maintenance',
      'website maintenance',
      'scheduled maintenance',
      'site offline',
      'website offline',
      'service unavailable - please try again later',
      'temporarily down for maintenance',
      'be right back - site maintenance',
      'enter password to access this site',
      'access restricted',
      'site not found',
      'page not found - 404',
      'website suspended',
      'account suspended',
      
      // Password protection patterns (based on found sites) - ONLY site-blocking patterns
      'enter password to access this site',
      'enter password below to access the store',
      'password protected site',
      'private store - access restricted',
      'members only site',
      
      // Spanish patterns
      'próximamente',
      'tienda no disponible',
      'sitio no disponible',
      'en construcción',
      'en mantenimiento',
      'temporalmente cerrado',
      'sitio web no disponible',
      
      // French patterns
      'bientôt disponible',
      'magasin indisponible',
      'site indisponible',
      'en maintenance',
      'temporairement fermé',
      'site web indisponible',
      
      // German patterns
      'demnächst verfügbar',
      'shop nicht verfügbar',
      'website nicht verfügbar',
      'wartungsmodus',
      'vorübergehend geschlossen',
      
      // Italian patterns
      'prossimamente',
      'negozio non disponibile',
      'sito non disponibile',
      'in manutenzione',
      'temporaneamente chiuso',
      
      // Portuguese patterns
      'em breve',
      'loja indisponível',
      'site indisponível',
      'em manutenção',
      'temporariamente fechado',
      
      // Japanese patterns
      'オープン予定',
      'ストア利用不可',
      'サイト利用不可',
      'メンテナンス中',
      '一時的に閉鎖',
      
      // Chinese patterns
      '即将开放',
      '商店不可用',
      '网站不可用',
      '维护中',
      '暂时关闭'
    ];

    // Major retailer whitelist to prevent false positives  
    const majorRetailerWhitelist = [
      'ulta.com',      // ✅ Ulta
      'bestbuy.com',   // ✅ Best Buy  
      'kohls.com',     // ✅ Kohl's
      'macys.com',     // ✅ Macy's
      'jcpenney.com',  // ✅ JCPenney
      'target.com',    // ✅ Target
      'walmart.com',   // ✅ Walmart
      'amazon.com',    // ✅ Amazon
      'sephora.com',   // ✅ Sephora
      'nordstrom.com', // ✅ Nordstrom
      'ebay.com',      // ✅ eBay
      'etsy.com',      // ✅ Etsy
      'shopify.com',   // ✅ Shopify stores
      'costco.com',    // ✅ Costco
      'homedepot.com', // ✅ Home Depot
      'lowes.com',     // ✅ Lowe's
      'wayfair.com',   // ✅ Wayfair
      'overstock.com', // ✅ Overstock
      'zappos.com',    // ✅ Zappos
      'tjmaxx.com',    // ✅ TJ Maxx
      'marshalls.com', // ✅ Marshalls
      'stubhub.com',   // ✅ StubHub
      'llbean.com',    // ✅ LL Bean
      'gap.com',       // ✅ Gap
      'oldnavy.com',   // ✅ Old Navy
      // + other major retailers
    ];

          // Variables to track results
          let unavailableWebsites = [];
          let checkedWebsites = [];
          let checkedCount = 0;
          const totalWebsites = websites.length;
          
          // Function to display running list of flagged sites
          function displayRunningFlaggedList() {
            console.log('\n🚨 RUNNING FLAGGED SITES LIST:');
            console.log(`📊 Total flagged sites: ${unavailableWebsites.length}/${checkedCount} checked`);
            console.log('─'.repeat(60));
            
            if (unavailableWebsites.length === 0) {
              console.log('✅ No sites flagged yet - all appear functional!');
            } else {
              unavailableWebsites.forEach((site, index) => {
                console.log(`${index + 1}. 🚩 ${site.name}`);
                console.log(`   🔗 ${site.url}`);
                console.log(`   📝 Reason: "${site.pattern}"`);
                console.log('');
              });
            }
            console.log('─'.repeat(60));
          }
          
          // Function to display all checked websites
          function displayCheckedWebsitesList() {
            console.log('\n📋 ALL CHECKED WEBSITES:');
            console.log(`📊 Total websites checked: ${checkedWebsites.length}/${totalWebsites}`);
            console.log('─'.repeat(80));
            
            if (checkedWebsites.length === 0) {
              console.log('ℹ️ No websites have been checked yet');
            } else {
              checkedWebsites.forEach((site, index) => {
                const status = unavailableWebsites.some(flagged => flagged.name === site.name && flagged.url === site.url) 
                  ? '🚩 FLAGGED' 
                  : '✅ AVAILABLE';
                
                console.log(`${index + 1}. ${status} ${site.name}`);
                console.log(`   🔗 ${site.url}`);
                
                if (status === '🚩 FLAGGED') {
                  const flaggedSite = unavailableWebsites.find(flagged => flagged.name === site.name && flagged.url === site.url);
                  if (flaggedSite) {
                    console.log(`   📝 Reason: "${flaggedSite.pattern}"`);
                  }
                }
                console.log('');
              });
            }
            console.log('─'.repeat(80));
          }
          
          // COMPREHENSIVE LOGGING: Track all manual review decisions
          console.log('\n🎯 MANUAL REVIEW TRACKING SYSTEM ACTIVATED');
          console.log('📋 Will log every site left open for manual review with detailed reasoning');
          console.log('💡 This helps identify patterns and fix false positives');
          console.log('='.repeat(70));
      
          // Shuffle websites for random checking order
          const shuffledWebsites = [...websites].sort(() => Math.random() - 0.5);
      
          console.log(`🚀 Starting availability check for ${websites.length} websites...`);
          console.log('🎲 Testing websites in RANDOM ORDER');
          console.log('🔍 Looking for unavailability messages in multiple languages:');
          console.log('   📝 English: opening soon, store unavailable, this website is for sale');
          console.log('   🇪🇸 Spanish: próximamente, tienda no disponible, en construcción');
          console.log('   🇫🇷 French: bientôt disponible, magasin indisponible, en maintenance');
          console.log('   🇩🇪 German: demnächst verfügbar, shop nicht verfügbar, wartungsmodus');
          console.log('   🇮🇹 Italian: prossimamente, negozio non disponibile, in manutenzione');
          console.log('   🇵🇹 Portuguese: em breve, loja indisponível, em manutenção');
          console.log('   🇯🇵 Japanese: オープン予定, ストア利用不可, メンテナンス中');
          console.log('   🇨🇳 Chinese: 即将开放, 商店不可用, 维护中');
          console.log('✅ Major retailers are whitelisted to prevent false positives');
          console.log('⏸️ PAUSE ANYTIME: Use F8 key or Playwright Inspector pause button');
          console.log('🌐 Unavailable tabs kept open for manual review (NO Excel automation)');
          console.log('');
          console.log('🎮 PAUSE CONTROLS:');
          console.log('   ⌨️ Press F8 key anytime during testing');
          console.log('   🖱️ Click "Pause" button in Playwright Inspector'); 
          console.log('   🔧 Use browser DevTools debugger if needed');
          console.log('   📊 Progress checkpoints every 10 websites (auto-continue)');
          console.log('='.repeat(70));
          
          // Add pause instructions and setup
          console.log('\n💡 PAUSE ANYTIME: Multiple ways to pause during testing');
          console.log('   🎯 Method 1: Press F8 key in Playwright Inspector');
          console.log('   🎯 Method 2: Click "Pause" button in Playwright Inspector');
          console.log('   🎯 Method 3: Press Ctrl+C in terminal to stop completely');
          console.log('   🎯 Method 4: Use browser DevTools debugger');
          console.log('='.repeat(70));
          
          // Set up keyboard listener for pause functionality
          try {
            await page.evaluate(() => {
              // Add a global pause flag that can be triggered
              window.testPauseRequested = false;
              
              // Listen for keydown events
              document.addEventListener('keydown', (event) => {
                // F8 key or P key to request pause
                if (event.key === 'F8' || (event.key === 'p' && event.ctrlKey)) {
                  window.testPauseRequested = true;
                  console.log('🛑 PAUSE REQUESTED - Will pause after current website');
                }
              });
              
              console.log('⌨️ Keyboard pause listener ready: Press F8 or Ctrl+P to pause');
            });
          } catch (e) {
            console.log('⚠️ Could not set up keyboard listener, use F8 in Playwright Inspector instead');
          }
          
          try {
            for (const website of shuffledWebsites) {
              checkedCount++;
              
              // Add website to checked list immediately
              checkedWebsites.push({
                name: website.name,
                url: website.url,
                checkedAt: new Date().toISOString()
              });
              
              console.log(`\n[${checkedCount}/${shuffledWebsites.length}] 🎲 Randomly checking: ${website.name}`);
              console.log(`🔗 URL: ${website.url}`);
              console.log(`📊 Current flagged sites: ${unavailableWebsites.length}`);
              console.log(`⏸️ Press F8, Ctrl+P, or use Playwright Inspector to pause anytime`);
              
              // Check if user requested pause
              try {
                const pauseRequested = await page.evaluate(() => window.testPauseRequested);
                if (pauseRequested) {
                  console.log('\n' + '⏸️'.repeat(30));
                  console.log('🛑 USER REQUESTED PAUSE');
                  console.log('⏸️'.repeat(30));
                  console.log(`📊 Current Progress: ${checkedCount}/${shuffledWebsites.length} websites checked`);
                  console.log(`🚨 Found ${unavailableWebsites.length} unavailable websites so far`);
                  console.log('');
                  console.log('📋 Unavailable websites found so far:');
                  if (unavailableWebsites.length > 0) {
                    unavailableWebsites.forEach((site, index) => {
                      console.log(`  ${index + 1}. ${site.name} - ${site.pattern}`);
                      console.log(`     🔗 ${site.url}`);
                    });
                  } else {
                    console.log('  ✅ No unavailable websites found yet');
                  }
                  
                  // Show all checked websites
                  displayCheckedWebsitesList();
                  console.log('');
                  console.log('💡 Options:');
                  console.log('  ▶️ Click RESUME to continue checking websites');
                  console.log('  🛑 Click STOP to end testing and review results');
                  console.log('⏸️'.repeat(30));
                  
                  // Reset pause flag and wait for user decision
                  await page.evaluate(() => { window.testPauseRequested = false; });
                  await page.pause();
                  console.log('▶️ Resuming website checking...\n');
                }
              } catch (e) {
                // Continue if pause check fails
              }
              
              // Optional checkpoint every 10 websites (but can pause anytime)
              if (checkedCount % 10 === 0) {
                console.log('\n' + '📊'.repeat(20));
                console.log('📊 PROGRESS CHECKPOINT');
                console.log('📊'.repeat(20));
                console.log(`📈 Progress: ${checkedCount}/${shuffledWebsites.length} websites checked`);
                console.log(`🚨 Found ${unavailableWebsites.length} unavailable websites so far`);
                console.log(`✅ Available: ${checkedCount - unavailableWebsites.length} websites`);
                console.log(`📊 Flagging rate: ${((unavailableWebsites.length / checkedCount) * 100).toFixed(1)}%`);
                console.log('');
                
                // Display the running flagged list at checkpoints
                displayRunningFlaggedList();
                
                console.log('💡 REMINDER: Press F8 anytime to pause and review results');
                console.log('▶️ Continuing automatically in 2 seconds...');
                console.log('📊'.repeat(20));
                
                // Short pause to read the checkpoint, but continue automatically
                await page.waitForTimeout(2000);
              }
              
              // Note: Whitelist check disabled since we're testing specific requested websites
              // All 4 websites will be tested regardless of their status
              
              try {
                console.log(`🌐 Navigating to: ${website.url}`);
                
                // IMMEDIATE DEBUG: Check if this is a force flag site
                const immediateCheckSites = ['gameboard', 'fanrek'];
                const isImmediateForceFlagSite = immediateCheckSites.some(site => website.name.toLowerCase().includes(site) || website.url.toLowerCase().includes(site));
                
                if (isImmediateForceFlagSite) {
                  console.log(`🚨🚨🚨 IMMEDIATE DETECTION: ${website.name} is a FORCE FLAG site!`);
                  console.log(`   - Website name: "${website.name}"`);
                  console.log(`   - Website URL: "${website.url}"`);
                  console.log(`   - This site MUST be flagged for manual review`);
                }
                
                // Navigate to website with optimized loading strategy
                await page.goto(website.url, { 
                  waitUntil: 'domcontentloaded',  // Fast initial load
                  timeout: 30000 // 30 seconds timeout
                });
                
                // Smart wait: Quick check first, then longer if needed
                await page.waitForTimeout(1000); // Quick 1 second wait
                
                // Special handling for problematic sites - give them more time to load error pages
                const waitTimeSites = ['gameboard', 'fanrek'];
                const isProblematicSite = waitTimeSites.some(site => website.name.toLowerCase().includes(site));
                
                if (isProblematicSite) {
                  console.log(`🚨 ${website.name}: Problematic site detected - using extended wait times for error page detection`);
                  await page.waitForTimeout(7000); // Extra time for problematic sites to show error content
                }
                
                // Check if content looks minimal/empty and needs more time
                let initialContent = await page.textContent('body');
                const contentLength = initialContent ? initialContent.trim().length : 0;
                
                if (contentLength < 100) {
                  console.log('🔄 Content seems minimal, waiting a bit more...');
                  await page.waitForTimeout(3000); // Additional 3 seconds for minimal content
                  
                  // For problematic sites, wait even longer for error pages to fully render
                  if (isProblematicSite) {
                    console.log(`🚨 ${website.name} with minimal content - waiting extra time for error page...`);
                    await page.waitForTimeout(7000); // Extra wait for problematic site error pages
                  }
                }
                
                            // Get page content and check for unavailability patterns
                  const pageContent = await page.textContent('body');
                  let pageText = pageContent ? pageContent.toLowerCase() : '';
                  
                  // Also check page title for additional context
                  const pageTitle = await page.title();
                  const titleText = pageTitle ? pageTitle.toLowerCase() : '';
                  
                  // ENHANCED CONTENT DETECTION: Scroll down to capture below-the-fold pricing
                  try {
                    console.log(`📜 ${website.name}: Scrolling to detect below-the-fold pricing...`);
                    
                    // Scroll down in increments to load all content and capture pricing
                    const scrollSteps = 3; // Number of scroll steps
                    for (let i = 0; i < scrollSteps; i++) {
                      // Scroll down by viewport height
                      await page.evaluate(() => {
                        window.scrollBy(0, window.innerHeight);
                      });
                      await page.waitForTimeout(1000); // Wait for content to load after scroll
                    }
                    
                    // Scroll back to top for consistency
                    await page.evaluate(() => {
                      window.scrollTo(0, 0);
                    });
                    await page.waitForTimeout(500);
                    
                    // Get updated content after scrolling
                    const scrolledContent = await page.textContent('body');
                    const scrolledText = scrolledContent ? scrolledContent.toLowerCase() : '';
                    
                    // Combine original and scrolled content for comprehensive detection
                    pageText = pageText + ' ' + scrolledText;
                    
                    console.log(`📜 ${website.name}: Content expanded from ${pageContent?.length || 0} to ${pageText.length} chars after scrolling`);
                    
                    // Check specifically for pricing that might have been revealed by scrolling
                    const pricingAfterScroll = /\$\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*\$|£\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*£|€\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*€|¥\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*¥/.test(scrolledText);
                    
                    if (pricingAfterScroll) {
                      const priceMatches = scrolledText.match(/\$\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*\$/g);
                      if (priceMatches) {
                        console.log(`💰 ${website.name}: Below-the-fold pricing found: ${priceMatches.slice(0, 3).join(', ')}`);
                      }
                    }
                    
                  } catch (scrollError) {
                    console.log(`⚠️ ${website.name}: Scrolling detection failed: ${scrollError.message}`);
                  }
                
                // BACKUP NUCLEAR OPTION: Force flag immediately after getting content
                const backupForceSites = ['gameboard', 'fanrek'];
                const shouldForceFlagBackup = backupForceSites.some(site => website.name.toLowerCase().includes(site) || website.url.toLowerCase().includes(site));
                
                if (shouldForceFlagBackup) {
                  console.log(`🚨🚨🚨 BACKUP NUCLEAR OPTION ACTIVATED for ${website.name}!`);
                  console.log(`   - This is the backup force flag system`);
                  console.log(`   - Content length: ${pageText.length} chars`);
                  console.log(`   - Page title: "${pageTitle}"`);
                  console.log(`   - Forcing immediate flagging NOW`);
                  
                  // Determine pattern based on content
                  let backupPattern = 'backup force flagged - manual verification required';
                  if (pageText.includes('not found')) backupPattern = 'site not found (backup detection)';
                  else if (pageText.includes('error')) backupPattern = 'error detected (backup detection)';
                  else if (pageText.includes('offline')) backupPattern = 'site offline (backup detection)';
                  else if (pageText.length < 200) backupPattern = 'minimal content (backup detection)';
                  
                  console.log(`🚨 BACKUP FORCE FLAGGING: "${backupPattern}"`);
                  
                  // Add to unavailable list immediately
                  unavailableWebsites.push({
                    name: website.name,
                    url: website.url,
                    pattern: backupPattern
                  });
                  
                  // Display running list
                  displayRunningFlaggedList();
                  
                  // Open in new tab immediately for backup force flagging
                  try {
                    console.log(`🚨 BACKUP FORCE: Opening ${website.name} in new tab for critical review`);
                    const newPage = await context.newPage();
                    await newPage.goto(website.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
                    console.log(`📑 BACKUP FORCE OPENED: ${website.name} - Critical issue requires manual verification`);
                    await page.bringToFront();
                  } catch (tabError) {
                    console.log(`⚠️ Tab opening failed but site still flagged: ${tabError.message}`);
                  }
                  
                  // Skip ALL remaining logic
                  console.log(`⏭️ BACKUP SKIP: Skipping all remaining logic for ${website.name}`);
                  continue;
                }
                
                // Enhanced content detection: trigger hover interactions AND click product links to reveal pricing
                try {
                  // Look for common e-commerce product elements that might have hover-revealed pricing or clickable products
                  const productElements = await page.locator('.product, .item, [class*="product"], [class*="item"], .card, [class*="card"], a[href*="product"], a[href*="shop"]').all();
                  
                  if (productElements.length > 0) {
                    console.log(`🔍 ${website.name}: Found ${productElements.length} potential product elements, checking for hover content and clickable products...`);
                    
                    // First, try hover interactions
                    for (let i = 0; i < Math.min(3, productElements.length); i++) {
                      try {
                        await productElements[i].hover({ timeout: 2000 });
                        await page.waitForTimeout(500); // Wait for hover effects
                      } catch (e) {
                        // Continue if hover fails
                      }
                    }
                    
                    // Try clicking on product links to check for deeper e-commerce functionality
                    // Enhanced for hotels: also detect room, suite, and booking links
                    // EXCLUDE social media links to prevent Facebook/Twitter tabs from opening
                    const allProductLinks = await page.locator('a[href*="product"], a[href*="shop"], a[href*="/p/"], .product a, .item a, [class*="product"] a, a[href*="room"], a[href*="suite"], a[href*="book"], a[href*="reserve"], a[href*="accommodation"], .room a, .suite a, [class*="room"] a, [class*="suite"] a').all();
                    
                    // Filter out social media, Google review, and policy links to prevent unwanted navigation
                    const productLinks = [];
                    for (const link of allProductLinks) {
                      const href = await link.getAttribute('href');
                      const className = await link.getAttribute('class') || '';
                      const linkText = await link.textContent() || '';
                      
                      const isSocialMedia = href && (
                        href.includes('facebook.com') || href.includes('fb.com') ||
                        href.includes('twitter.com') || href.includes('t.co') ||
                        href.includes('instagram.com') || href.includes('linkedin.com') ||
                        href.includes('youtube.com') || href.includes('tiktok.com') ||
                        href.includes('pinterest.com') || href.includes('snapchat.com') ||
                        className.includes('social') || className.includes('share')
                      );
                      
                      const isGoogleReviewLink = href && (
                        href.includes('google.com/reviews') ||
                        href.includes('google.com/shopping') ||
                        href.includes('google.com/maps') ||
                        className.includes('review') ||
                        linkText.toLowerCase().includes('google review') ||
                        linkText.toLowerCase().includes('customer review')
                      );
                      
                      const isPolicyLink = href && (
                        href.includes('/privacy') || href.includes('/policy') ||
                        href.includes('/terms') || href.includes('/legal') ||
                        linkText.toLowerCase().includes('privacy policy') ||
                        linkText.toLowerCase().includes('terms of service') ||
                        linkText.toLowerCase().includes('cookie policy')
                      );
                      
                      if (!isSocialMedia && !isGoogleReviewLink && !isPolicyLink) {
                        productLinks.push(link);
                      } else {
                        let reason = '';
                        if (isSocialMedia) reason = 'social media';
                        else if (isGoogleReviewLink) reason = 'Google review';
                        else if (isPolicyLink) reason = 'policy/legal';
                        console.log(`🚫 Excluded ${reason} link: ${href}`);
                      }
                    }
                    
                    if (productLinks.length > 0) {
                      console.log(`🔍 ${website.name}: Found ${productLinks.length} product/room links, testing one for functional features...`);
                      
                      try {
                        // Get the current page URL
                        const currentUrl = page.url();
                        
                        // Click on the first product link
                        await productLinks[0].click({ timeout: 3000 });
                        await page.waitForTimeout(2000); // Wait for page to load
                        
                        // Check if we navigated to a product page
                        const newUrl = page.url();
                        if (newUrl !== currentUrl) {
                          console.log(`🔍 ${website.name}: Successfully navigated to product/room page: ${newUrl}`);
                          
                          // Get content from the product page
                          const productPageContent = await page.textContent('body');
                          const productPageText = productPageContent ? productPageContent.toLowerCase() : '';
                          
                          // Look for e-commerce indicators on product page (enhanced for hotels)
                          const hasProductPagePricing = (productPageText.includes('$') || productPageText.includes('£') || productPageText.includes('€') || productPageText.includes('¥')) &&
                                                       (/\$\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*\$|£\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*£|€\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*€|¥\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*¥/.test(productPageText));
                          
                          // Enhanced hotel room page pricing detection
                          const hasHotelPagePricing = (/\$\s*\d+(?:\.\d{1,2})?\s*\/\s*night|\$\s*\d+(?:\.\d{1,2})?\s*per\s*night|\$\s*\d+(?:\.\d{1,2})?\s*\/\s*room|room\s*from\s*\$\s*\d+|nightly\s*rate\s*\$\s*\d+/.test(productPageText)) ||
                                                    (/£\s*\d+(?:\.\d{1,2})?\s*\/\s*night|£\s*\d+(?:\.\d{1,2})?\s*per\s*night|£\s*\d+(?:\.\d{1,2})?\s*\/\s*room|room\s*from\s*£\s*\d+|nightly\s*rate\s*£\s*\d+/.test(productPageText)) ||
                                                    (/€\s*\d+(?:\.\d{1,2})?\s*\/\s*night|€\s*\d+(?:\.\d{1,2})?\s*per\s*night|€\s*\d+(?:\.\d{1,2})?\s*\/\s*room|room\s*from\s*€\s*\d+|nightly\s*rate\s*€\s*\d+/.test(productPageText));
                          
                          const hasProductPageShopping = productPageText.includes('add to cart') || productPageText.includes('buy now') || 
                                                        productPageText.includes('add to bag') || productPageText.includes('purchase');
                          
                          const hasHotelPageBooking = productPageText.includes('book now') || productPageText.includes('reserve now') || 
                                                    productPageText.includes('check availability') || productPageText.includes('book this room') ||
                                                    productPageText.includes('reserve this room') || productPageText.includes('book room') ||
                                                    productPageText.includes('select room') || productPageText.includes('choose dates');
                          
                          const hasPageFunctionality = hasProductPagePricing || hasProductPageShopping || hasHotelPagePricing || hasHotelPageBooking;
                          
                          if (hasPageFunctionality) {
                            const pageType = (hasHotelPagePricing || hasHotelPageBooking) ? 'hotel room' : 'product';
                            console.log(`✅ ${website.name}: ${pageType} page has functional features`);
                            console.log(`   - Product pricing: ${hasProductPagePricing}, Hotel pricing: ${hasHotelPagePricing}`);
                            console.log(`   - Shopping: ${hasProductPageShopping}, Hotel booking: ${hasHotelPageBooking}`);
                            
                            // Add product/room page content to our analysis
                            pageText = pageText + ' ' + productPageText;
                            
                            // Navigate back to homepage for continued analysis
                            await page.goto(website.url, { timeout: 10000 });
                            await page.waitForTimeout(1000);
                          } else {
                            console.log(`⚠️ ${website.name}: Product/room page found but no clear functional features`);
                            // Navigate back to homepage
                            await page.goto(website.url, { timeout: 10000 });
                            await page.waitForTimeout(1000);
                          }
                        }
                      } catch (e) {
                        console.log(`⚠️ ${website.name}: Product link click failed: ${e.message}`);
                        // Try to navigate back to homepage if we got lost
                        try {
                          await page.goto(website.url, { timeout: 10000 });
                          await page.waitForTimeout(1000);
                        } catch (backError) {
                          console.log(`⚠️ ${website.name}: Could not navigate back to homepage`);
                        }
                      }
                    }
                    
                    // Get updated page content after all interactions
                    const updatedContent = await page.textContent('body');
                    const updatedText = updatedContent ? updatedContent.toLowerCase() : '';
                    
                    // Combine original and updated content for comprehensive check
                    pageText = pageText + ' ' + updatedText;
                    
                    console.log(`🔍 ${website.name}: Content expanded from ${pageContent?.length || 0} to ${pageText.length} chars after interactions`);
                  }
                } catch (e) {
                  console.log(`⚠️ ${website.name}: Enhanced detection failed, using static content only: ${e.message}`);
                }
                
                // Check for unavailability patterns with better context
                let foundPattern = null;
                
                // Enhanced context detection function to avoid JavaScript/JSON false positives
                function isInJavaScriptContext(text, pattern, index) {
                  const start = Math.max(0, index - 80);
                  const end = Math.min(text.length, index + pattern.length + 80);
                  const context = text.substring(start, end);
                  
                  // Check for JavaScript/JSON indicators around the pattern
                  const jsIndicators = [
                    '":{"', '"title":"', '"description":"', '"message":"', '"error":"',
                    'console.', 'function', 'var ', 'let ', 'const ', 'window.',
                    '.error', '.log', 'throw new', 'catch', 'try', 'json.',
                    '{"', '"}', '":"', ',"', '":', 'ajax', 'fetch',
                    'script>', '</script', 'javascript:', 'data-', 'config',
                    'localization', 'translation', 'i18n', 'strings'
                  ];
                  
                  return jsIndicators.some(indicator => context.includes(indicator));
                }
                
                // Quick content analysis
                console.log(`📊 Content: ${pageText.length} chars, Title: "${pageTitle}"`);
                
                // Check for dollar sign indicating pricing/functioning store (enhanced detection)
                const hasPricing = (pageText.includes('$') || pageText.includes('£') || pageText.includes('€') || pageText.includes('¥')) &&
                                  // Must also have numbers near currency symbols to be valid pricing (including decimals)
                                  (/\$\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*\$|£\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*£|€\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*€|¥\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*¥/.test(pageText));
                
                // Check for percentage off codes indicating active promotions
                const hasPercentageOff = /\d+%\s*off|\d+%\s*discount|\d+\s*percent\s*off|save\s*\d+%|up\s*to\s*\d+%\s*off/.test(pageText);
                
                const hasShoppingFeatures = pageText.includes('add to cart') || pageText.includes('buy now') || 
                                           pageText.includes('shop now') || pageText.includes('checkout') ||
                                           pageText.includes('purchase') || pageText.includes('order now') ||
                                           pageText.includes('get yours') || pageText.includes('buy it now');
                
                // Enhanced hotel booking detection
                const hasHotelBookingFeatures = pageText.includes('book now') || pageText.includes('reserve now') || 
                                              pageText.includes('check availability') || pageText.includes('book a room') ||
                                              pageText.includes('make a reservation') || pageText.includes('reserve a room') ||
                                              pageText.includes('book your stay') || pageText.includes('check rates') ||
                                              pageText.includes('book direct') || pageText.includes('reserve direct') ||
                                              pageText.includes('check-in') || pageText.includes('check-out') ||
                                              pageText.includes('room rates') || pageText.includes('best rate') ||
                                              pageText.includes('book online') || pageText.includes('reserve online') ||
                                              pageText.includes('availability calendar') || pageText.includes('select dates') ||
                                              pageText.includes('book room') || pageText.includes('hotel booking') ||
                                              pageText.includes('room booking') || pageText.includes('reservation system') ||
                                              pageText.includes('guests') && pageText.includes('nights') ||
                                              pageText.includes('arrival') && pageText.includes('departure') ||
                                              pageText.includes('rooms available') || pageText.includes('vacancy') ||
                                              pageText.includes('hotel deals') || pageText.includes('special offers') ||
                                              pageText.includes('packages') && (pageText.includes('hotel') || pageText.includes('resort')) ||
                                              pageText.includes('per night') || pageText.includes('/night') ||
                                              pageText.includes('nightly rate') || pageText.includes('room type') ||
                                              pageText.includes('suite') && pageText.includes('available') ||
                                              pageText.includes('book this hotel') || pageText.includes('reserve this hotel');
                
                // Enhanced travel booking detection (flights, tours, experiences)
                const hasTravelBookingFeatures = pageText.includes('book flight') || pageText.includes('flight booking') ||
                                               pageText.includes('search flights') || pageText.includes('find flights') ||
                                               pageText.includes('flight deals') || pageText.includes('cheap flights') ||
                                               pageText.includes('flight search') || pageText.includes('book now') ||
                                               pageText.includes('departure') && pageText.includes('arrival') ||
                                               pageText.includes('one way') || pageText.includes('round trip') ||
                                               pageText.includes('multi-city') || pageText.includes('travelers') ||
                                               pageText.includes('passengers') || pageText.includes('airline') ||
                                               pageText.includes('travel dates') || pageText.includes('departure date') ||
                                               pageText.includes('return date') || pageText.includes('book travel') ||
                                               pageText.includes('travel booking') || pageText.includes('vacation packages') ||
                                               pageText.includes('tour packages') || pageText.includes('travel deals') ||
                                               pageText.includes('flights') || pageText.includes('airfare') ||
                                               pageText.includes('destinations') || pageText.includes('airports');
                
                // Enhanced ticket/event booking detection (concerts, shows, events)
                const hasTicketBookingFeatures = pageText.includes('buy tickets') || pageText.includes('ticket sales') ||
                                               pageText.includes('book tickets') || pageText.includes('purchase tickets') ||
                                               pageText.includes('ticket prices') || pageText.includes('show times') ||
                                               pageText.includes('event tickets') || pageText.includes('concert tickets') ||
                                               pageText.includes('theater tickets') || pageText.includes('show tickets') ||
                                               pageText.includes('tickets available') || pageText.includes('ticket booking') ||
                                               pageText.includes('select seats') || pageText.includes('seat selection') ||
                                               pageText.includes('box office') || pageText.includes('admission') ||
                                               pageText.includes('event date') || pageText.includes('show date') ||
                                               pageText.includes('venue') || pageText.includes('seating chart') ||
                                               pageText.includes('ticket office') || pageText.includes('get tickets') ||
                                               pageText.includes('tickets') || pageText.includes('shows') ||
                                               pageText.includes('events') || pageText.includes('performances') ||
                                               pageText.includes('concerts') || pageText.includes('theater');
                
                // Hotel-specific pricing patterns (rates per night, room pricing)
                const hasHotelPricing = (/\$\s*\d+(?:\.\d{1,2})?\s*\/\s*night|\$\s*\d+(?:\.\d{1,2})?\s*per\s*night|\$\s*\d+(?:\.\d{1,2})?\s*\/\s*room|room\s*from\s*\$\s*\d+|\$\s*\d+(?:\.\d{1,2})?\s*\/\s*stay|nightly\s*rate\s*\$\s*\d+/.test(pageText)) ||
                                      (/£\s*\d+(?:\.\d{1,2})?\s*\/\s*night|£\s*\d+(?:\.\d{1,2})?\s*per\s*night|£\s*\d+(?:\.\d{1,2})?\s*\/\s*room|room\s*from\s*£\s*\d+|nightly\s*rate\s*£\s*\d+/.test(pageText)) ||
                                      (/€\s*\d+(?:\.\d{1,2})?\s*\/\s*night|€\s*\d+(?:\.\d{1,2})?\s*per\s*night|€\s*\d+(?:\.\d{1,2})?\s*\/\s*room|room\s*from\s*€\s*\d+|nightly\s*rate\s*€\s*\d+/.test(pageText));
                
                // Travel-specific pricing patterns (flights, packages, tours)
                const hasTravelPricing = (/\$\s*\d+(?:\.\d{1,2})?\s*\/\s*person|\$\s*\d+(?:\.\d{1,2})?\s*per\s*person|from\s*\$\s*\d+|starting\s*at\s*\$\s*\d+|flight\s*from\s*\$\s*\d+|tickets?\s*from\s*\$\s*\d+|flights?\s*\$\s*\d+|\$\s*\d+\s*flights?/.test(pageText)) ||
                                        (/£\s*\d+(?:\.\d{1,2})?\s*\/\s*person|£\s*\d+(?:\.\d{1,2})?\s*per\s*person|from\s*£\s*\d+|starting\s*at\s*£\s*\d+|flight\s*from\s*£\s*\d+|tickets?\s*from\s*£\s*\d+|flights?\s*£\s*\d+|£\s*\d+\s*flights?/.test(pageText)) ||
                                        (/€\s*\d+(?:\.\d{1,2})?\s*\/\s*person|€\s*\d+(?:\.\d{1,2})?\s*per\s*person|from\s*€\s*\d+|starting\s*at\s*€\s*\d+|flight\s*from\s*€\s*\d+|tickets?\s*from\s*€\s*\d+|flights?\s*€\s*\d+|€\s*\d+\s*flights?/.test(pageText));
                
                // Ticket-specific pricing patterns (events, shows, concerts)  
                const hasTicketPricing = (/\$\s*\d+(?:\.\d{1,2})?\s*\/\s*ticket|\$\s*\d+(?:\.\d{1,2})?\s*per\s*ticket|tickets?\s*\$\s*\d+|from\s*\$\s*\d+\s*each|admission\s*\$\s*\d+/.test(pageText)) ||
                                        (/£\s*\d+(?:\.\d{1,2})?\s*\/\s*ticket|£\s*\d+(?:\.\d{1,2})?\s*per\s*ticket|tickets?\s*£\s*\d+|from\s*£\s*\d+\s*each|admission\s*£\s*\d+/.test(pageText)) ||
                                        (/€\s*\d+(?:\.\d{1,2})?\s*\/\s*ticket|€\s*\d+(?:\.\d{1,2})?\s*per\s*ticket|tickets?\s*€\s*\d+|from\s*€\s*\d+\s*each|admission\s*€\s*\d+/.test(pageText));
                
                // Special handling for Shopify sites - they often have template text even when unavailable
                const isShopifySite = website.url.includes('myshopify.com');
                if (isShopifySite) {
                  console.log(`🛍️ ${website.name}: Shopify site detected - will check more thoroughly`);
                }
                
                // Check for unavailability patterns first to catch "store is unavailable" type messages
                let hasUnavailabilityPattern = false;
                let foundUnavailabilityPattern = '';
                for (const pattern of unavailabilityPatterns) {
                  if (pageText.includes(pattern.toLowerCase()) || titleText.includes(pattern.toLowerCase())) {
                    hasUnavailabilityPattern = true;
                    foundUnavailabilityPattern = pattern;
                    break;
                  }
                }
                
                // Special debugging for Gameboard since it's being incorrectly skipped
                if (website.name.toLowerCase().includes('gameboard')) {
                  console.log(`🎮 ${website.name}: SPECIAL DEBUG for Gameboard`);
                  console.log(`   - Has pricing: ${hasPricing}`);
                  console.log(`   - Has shopping: ${hasShoppingFeatures}`);
                  console.log(`   - Has percentage off: ${hasPercentageOff}`);
                  console.log(`   - Has unavailability pattern: ${hasUnavailabilityPattern}`);
                  console.log(`   - Found pattern: "${foundUnavailabilityPattern}"`);
                  console.log(`   - Content length: ${pageText.length} chars`);
                  console.log(`   - Page title: "${pageTitle}"`);
                  
                  // Show all currency symbols found
                  const currencyFound = [];
                  if (pageText.includes('$')) currencyFound.push('$');
                  if (pageText.includes('£')) currencyFound.push('£');
                  if (pageText.includes('€')) currencyFound.push('€');
                  if (pageText.includes('¥')) currencyFound.push('¥');
                  console.log(`   - Currency symbols found: ${currencyFound.join(', ') || 'none'}`);
                  
                  // Show first 500 chars of content for analysis
                  console.log(`   - Content sample: "${pageText.substring(0, 500)}..."`);
                  
                  // Check for common error page indicators for Gameboard
                  const errorPageIndicators = [
                    'not found', 'site not found', 'page not found', 'website not found',
                    'error 404', '404 error', 'server error', 'temporarily unavailable',
                    'site offline', 'website offline', 'site maintenance', 'website maintenance', 'down for maintenance',
                    'suspended', 'domain expired', 'this site', 'parked domain'
                  ];
                  
                  const foundErrorIndicators = errorPageIndicators.filter(indicator => 
                    pageText.includes(indicator.toLowerCase()) || titleText.includes(indicator.toLowerCase())
                  );
                  
                  if (foundErrorIndicators.length > 0) {
                    console.log(`🚨 ${website.name}: GAMEBOARD ERROR INDICATORS FOUND: ${foundErrorIndicators.join(', ')}`);
                    console.log(`🚨 ${website.name}: FORCING GAMEBOARD TO BE FLAGGED FOR REVIEW`);
                  } else {
                    console.log(`⚠️ ${website.name}: No clear error indicators found for Gameboard`);
                  }
                }
                
                // Enhanced site type detection
                const isHotelSite = website.name.toLowerCase().includes('hotel') || 
                                   website.name.toLowerCase().includes('resort') ||
                                   website.name.toLowerCase().includes('hospitality') ||
                                   website.url.toLowerCase().includes('hotel');
                
                const isTravelSite = website.name.toLowerCase().includes('flight') || 
                                   website.name.toLowerCase().includes('travel') ||
                                   website.name.toLowerCase().includes('airline') ||
                                   website.name.toLowerCase().includes('cheapflightsfares') ||
                                   website.url.toLowerCase().includes('flight') ||
                                   website.url.toLowerCase().includes('travel') ||
                                   website.url.toLowerCase().includes('cheapflightsfares');
                                   
                const isTicketSite = website.name.toLowerCase().includes('ticket') || 
                                   website.name.toLowerCase().includes('tix') ||
                                   website.name.toLowerCase().includes('todaytix') ||
                                   website.name.toLowerCase().includes('event') ||
                                   website.url.toLowerCase().includes('ticket') ||
                                   website.url.toLowerCase().includes('tix') ||
                                   website.url.toLowerCase().includes('todaytix');
                
                // Combined functional site detection (e-commerce + hotel + travel + tickets)
                const hasFunctionalFeatures = hasShoppingFeatures || hasHotelBookingFeatures || hasTravelBookingFeatures || hasTicketBookingFeatures;
                const hasAnyPricing = hasPricing || hasHotelPricing || hasTravelPricing || hasTicketPricing;
                
                // Debug logging for pricing sites (enhanced for all site types)
                if (hasAnyPricing || hasFunctionalFeatures || hasPercentageOff) {
                  let siteType = 'E-COMMERCE';
                  if (isHotelSite) siteType = 'HOTEL';
                  else if (isTravelSite) siteType = 'TRAVEL';
                  else if (isTicketSite) siteType = 'TICKET/EVENT';
                  
                  console.log(`💰 ${website.name}: ${siteType} site with functionality detected`);
                  console.log(`   - Standard pricing: ${hasPricing}`);
                  console.log(`   - Hotel pricing: ${hasHotelPricing}`);
                  console.log(`   - Travel pricing: ${hasTravelPricing}`);
                  console.log(`   - Ticket pricing: ${hasTicketPricing}`);
                  console.log(`   - Shopping features: ${hasShoppingFeatures}`);
                  console.log(`   - Hotel booking features: ${hasHotelBookingFeatures}`);
                  console.log(`   - Travel booking features: ${hasTravelBookingFeatures}`);
                  console.log(`   - Ticket booking features: ${hasTicketBookingFeatures}`);
                  console.log(`   - Percentage off: ${hasPercentageOff}`);
                  
                  // CRITICAL DEBUG: Check if this functional site has any unavailability patterns
                  if (hasUnavailabilityPattern) {
                    console.log(`🚨 CRITICAL: ${website.name} has functionality BUT unavailability pattern: "${foundUnavailabilityPattern}"`);
                    console.log(`🔍 PATTERN SEARCH: Checking why this pattern was detected...`);
                    
                    // Show context around the pattern in the page text
                    const patternIndex = pageText.indexOf(foundUnavailabilityPattern.toLowerCase());
                    if (patternIndex !== -1) {
                      const start = Math.max(0, patternIndex - 100);
                      const end = Math.min(pageText.length, patternIndex + foundUnavailabilityPattern.length + 100);
                      const context = pageText.substring(start, end);
                      console.log(`📝 PATTERN CONTEXT: "...${context}..."`);
                    }
                    
                    // Also check title for pattern
                    if (titleText.includes(foundUnavailabilityPattern.toLowerCase())) {
                      console.log(`📄 PATTERN IN TITLE: "${titleText}"`);
                    }
                    
                    console.log(`❗ This might be causing false positive flagging!`);
                  }
                  
                  // Additional debugging for sites with pricing that might still be flagged
                  if (pageText.includes('$')) {
                    const priceMatches = pageText.match(/\$\s*\d+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*\$/g);
                    if (priceMatches) {
                      console.log(`💲 ${website.name}: Price examples found: ${priceMatches.slice(0, 3).join(', ')}`);
                    } else {
                      console.log(`💲 ${website.name}: Has $ symbol but no valid price format detected`);
                    }
                  }
                }
                
                // Define strong unavailability patterns that override pricing
                // CRITICAL: Only include patterns that indicate SITE-LEVEL unavailability
                const strongUnavailabilityPatterns = [
                  'this store is unavailable',
                  'our store is unavailable', 
                  'store is currently unavailable',
                  'sorry, this store is currently unavailable',
                  'store temporarily closed',
                  'shop temporarily closed',
                  'website temporarily unavailable',
                  'site temporarily unavailable',
                  'this website is for sale',
                  'this domain is for sale',
                  'enter password to access this site',
                  'website suspended',
                  'account suspended',
                  'website maintenance mode',
                  'site maintenance mode',
                  'down for maintenance',
                  'site not found',
                  'website not found',
                  'page not found - 404',
                  '404 error',
                  'error 404'
                  // REMOVED: 'not found' and '404 not found' - too broad, catches JavaScript and other legitimate uses
                ];
                
                const hasStrongUnavailabilityPattern = strongUnavailabilityPatterns.some(pattern => 
                  pageText.includes(pattern.toLowerCase()) || titleText.includes(pattern.toLowerCase())
                );
                
                // Note: Major brands are now protected with absolute protection earlier in the flow
                
                // Special debug logging for "not found" scenarios
                const hasNotFoundPattern = pageText.includes('not found') || titleText.includes('not found') ||
                                          pageText.includes('site not found') || titleText.includes('site not found');
                if (hasNotFoundPattern) {
                  console.log(`🔍 ${website.name}: "Not found" pattern detected in content`);
                  console.log(`📄 Title: "${pageTitle}"`);
                  console.log(`📝 Content sample: "${pageText.substring(0, 200)}..."`);
                }
                
                // NUCLEAR OPTION: Force certain problematic sites to ALWAYS be flagged for manual review
                const nuclearForceSites = ['gameboard', 'fanrek'];
                const shouldForceFlag = nuclearForceSites.some(site => website.name.toLowerCase().includes(site) || website.url.toLowerCase().includes(site));
                
                if (shouldForceFlag) {
                  console.log(`🚨 ${website.name}: FORCE FLAG SITE DETECTED - MANDATORY MANUAL REVIEW`);
                  console.log(`   - This site is known to be problematic and requires manual verification`);
                  console.log(`   - Will be flagged regardless of content, pricing, or any other indicators`);
                  
                  // Force immediate flagging with intelligent pattern detection
                  let forcePattern = 'force flagged - requires manual verification';
                  
                  // Try to detect the actual issue for better reporting
                  if (pageText.includes('not found') || titleText.includes('not found')) {
                    forcePattern = 'site not found';
                  } else if (pageText.includes('error') || titleText.includes('error')) {
                    forcePattern = 'error page detected';
                  } else if (pageText.includes('offline') || pageText.includes('unavailable')) {
                    forcePattern = 'site offline or unavailable';
                  } else if (pageText.includes('website coming soon') || pageText.includes('site coming soon') || pageText.includes('under construction')) {
                    forcePattern = 'site under construction';
                  } else if (pageText.includes('site maintenance') || pageText.includes('website maintenance') || pageText.includes('website maintenance mode') || pageText.includes('site maintenance mode')) {
                    forcePattern = 'maintenance mode';
                  } else if (pageText.trim().length < 200) {
                    forcePattern = 'minimal content detected';
                  }
                  
                  console.log(`🚨 ${website.name}: FORCE FLAGGING with pattern: "${forcePattern}"`);
                  console.log(`   - Content length: ${pageText.length} chars`);
                  console.log(`   - Page title: "${pageTitle}"`);
                  console.log(`   - Content sample: "${pageText.substring(0, 300)}..."`);
                  
                  // Add to unavailable list
                  unavailableWebsites.push({
                    name: website.name,
                    url: website.url,
                    pattern: forcePattern
                  });
                  
                  // Display running list
                  displayRunningFlaggedList();
                  
                  // Open in new tab for manual review
                  const newPage = await context.newPage();
                  await newPage.goto(website.url);
                  console.log(`📑 FORCE OPENED: ${website.name} in new tab for mandatory manual review`);
                  
                  // Switch back to the main testing page
                  await page.bringToFront();
                  console.log(`🔄 Switched back to main testing tab to continue checking remaining websites`);
                  
                  // Skip all other logic
                  continue;
                }
                
                            // First, check if this is a major brand that should NEVER be flagged
                  const majorBrands = ['clarks', 'imarku', 'creme de la mer', 'clarks botanicals', 'bougerv', 'myeyebb', 'kimtrue', 'lifeline skincare', 'grown brilliance', 'anuschka', 'todaytix', 'cheapflightsfares', 'lifepro fitness', 'lifepro', 'woosh beauty', 'resorts world'];
                  
                  // Debug logging for specific problematic sites
                  const problemSites = ['todaytix', 'cheapflightsfares', 'lifepro'];
                  const isProblemSite = problemSites.some(site => website.name.toLowerCase().includes(site) || website.url.toLowerCase().includes(site));
                  
                  if (isProblemSite) {
                    console.log(`🔧 DEBUG: Checking major brand protection for ${website.name}`);
                    console.log(`   - Website name: "${website.name}"`);
                    console.log(`   - Website URL: "${website.url}"`);
                    console.log(`   - Name lowercase: "${website.name.toLowerCase()}"`);
                    console.log(`   - URL lowercase: "${website.url.toLowerCase()}"`);
                    console.log(`   - Checking against brands: ${majorBrands.join(', ')}`);
                  }
                  
                  const isMajorBrand = majorBrands.some(brand => {
                    const nameMatch = website.name.toLowerCase().includes(brand);
                    const urlMatch = website.url.toLowerCase().includes(brand);
                    
                    if (isProblemSite && (nameMatch || urlMatch)) {
                      console.log(`   - ✅ MATCH FOUND with brand "${brand}": name(${nameMatch}) url(${urlMatch})`);
                    }
                    
                    return nameMatch || urlMatch;
                  });
                
                // UNIVERSAL BUSINESS MODEL DETECTION: Comprehensive approach for modern websites
                const businessModels = {
                  ticketing: {
                    sites: ['todaytix', 'stubhub', 'ticketmaster', 'vivid seats', 'seatgeek'],
                    contentPatterns: ['tickets', 'shows', 'events', 'theater', 'concert', 'venue', 'performance'],
                    pricingPatterns: [/\$\d+.*ticket/i, /tickets.*\$\d+/i, /from.*\$\d+/i],
                    functionalIndicators: ['buy tickets', 'select seats', 'choose event', 'book tickets', 'event listing']
                  },
                  travel: {
                    sites: ['cheapflightsfares', 'expedia', 'kayak', 'booking', 'priceline', 'orbitz'],
                    contentPatterns: ['flights', 'hotels', 'travel', 'destinations', 'airlines', 'airports', 'booking'],
                    pricingPatterns: [/\$\d+.*flight/i, /flights.*\$\d+/i, /from.*\$\d+/i, /starting.*\$\d+/i],
                    functionalIndicators: ['search flights', 'book flight', 'find flights', 'travel deals', 'flight search']
                  },
                  fitness: {
                    sites: ['lifepro fitness', 'lifepro', 'peloton', 'nordictrack', 'bowflex'],
                    contentPatterns: ['fitness', 'workout', 'exercise', 'equipment', 'gym', 'training', 'health'],
                    pricingPatterns: [/\$\d+/i],
                    functionalIndicators: ['buy now', 'add to cart', 'shop now', 'order now', 'purchase']
                  },
                  luxury: {
                    sites: ['anuschka', 'creme de la mer', 'grown brilliance'],
                    contentPatterns: ['luxury', 'premium', 'collection', 'exclusive', 'designer'],
                    pricingPatterns: [/\$\d+/i],
                    functionalIndicators: ['shop', 'buy', 'purchase', 'add to cart', 'collection']
                  },
                  domainMarketplace: {
                    sites: ['hugedomains', 'sedo', 'godaddy auctions', 'namecheap marketplace', 'flippa'],
                    contentPatterns: ['domain', 'domains', 'domain name', 'domain marketplace', 'domain auction', 'domain broker', 'domain investment', 'premium domain'],
                    pricingPatterns: [/\$\d+.*domain/i, /domain.*\$\d+/i, /\$\d+/i],
                    functionalIndicators: ['buy now', 'buy domain', 'purchase domain', 'domain for sale', 'make offer', 'payment plan', 'monthly payments']
                  }
                };
                
                // Detect business model and apply appropriate logic
                let detectedModel = null;
                let confidence = 0;
                
                for (const [modelName, model] of Object.entries(businessModels)) {
                  const siteMatch = model.sites.some(site => 
                    website.name.toLowerCase().includes(site) || 
                    website.url.toLowerCase().includes(site) ||
                    titleText.includes(site.toLowerCase())
                  );
                  
                  if (siteMatch) {
                    // Check for supporting evidence
                    const contentScore = model.contentPatterns.filter(pattern => 
                      pageText.includes(pattern.toLowerCase())
                    ).length;
                    
                    const pricingScore = model.pricingPatterns.filter(pattern => 
                      pattern.test(pageText)
                    ).length;
                    
                    const functionalScore = model.functionalIndicators.filter(indicator => 
                      pageText.includes(indicator.toLowerCase())
                    ).length;
                    
                    const totalScore = contentScore + pricingScore + functionalScore;
                    
                    if (totalScore > confidence) {
                      detectedModel = modelName;
                      confidence = totalScore;
                    }
                  }
                }
                
                // If we detected a business model, apply appropriate logic
                if (detectedModel && confidence > 0) {
                  console.log(`🎯 ${website.name}: BUSINESS MODEL DETECTED - ${detectedModel.toUpperCase()}`);
                  console.log(`   - Confidence score: ${confidence}`);
                  console.log(`   - Model: ${detectedModel}`);
                  console.log(`   - This site has functional business model indicators`);
                  
                  // Special handling for domain marketplaces - they legitimately use "domain for sale"
                  if (detectedModel === 'domainMarketplace') {
                    console.log(`🌐 DOMAIN MARKETPLACE DETECTED: ${website.name}`);
                    console.log(`   - "Domain for sale" patterns are legitimate business model`);
                    console.log(`   - Overriding critical pattern detection for domain sales`);
                  }
                  
                  console.log(`✅ BUSINESS MODEL OVERRIDE: ${website.name} is automatically considered available`);
                  console.log(`⏭️ BUSINESS MODEL SKIP: ${website.name} - functional business detected`);
                  continue; // Skip - business model is clearly functional
                }
                
                // NUCLEAR OPTION: Hardcoded sites that must NEVER be flagged (backup)
                const neverFlagSites = ['todaytix', 'cheapflightsfares', 'lifepro fitness', 'lifepro', 'anuschka', 'woosh beauty', 'resorts world'];
                const shouldNeverFlag = neverFlagSites.some(site => 
                  website.name.toLowerCase().includes(site) || website.url.toLowerCase().includes(site)
                );
                
                if (shouldNeverFlag) {
                  console.log(`🚫 ${website.name}: NUCLEAR PROTECTION - NEVER FLAG LIST`);
                  console.log(`   - This site is on the never-flag list`);
                  console.log(`   - Absolutely cannot be flagged under any circumstances`);
                  console.log(`✅ NUCLEAR OVERRIDE: ${website.name} is automatically considered available`);
                  console.log(`⏭️ NUCLEAR SKIP: ${website.name} - hardcoded protection`);
                  continue; // Nuclear skip - absolutely nothing can flag this site
                }
                
                // MAJOR BRAND PROTECTION: Skip problematic detection for known functioning brands
                if (isMajorBrand) {
                  console.log(`🏢 ${website.name}: MAJOR BRAND detected - ABSOLUTE PROTECTION enabled`);
                  console.log(`   - This brand is protected from ALL flagging logic`);
                  console.log(`   - Will NEVER be flagged regardless of content`);
                  console.log(`✅ MAJOR BRAND OVERRIDE: ${website.name} is automatically considered available`);
                  console.log(`⏭️ SKIPPING: ${website.name} - major brand absolute protection`);
                  continue; // Skip ALL detection logic for major brands
                }
                
                // Continue with normal processing for major brands and non-problematic sites
                
                // Note: Major brand protection now happens earlier with absolute protection
                
                // Critical store unavailability patterns that should NEVER be skipped
                const criticalUnavailabilityMessages = [
                  'this store is unavailable',
                  'our store is unavailable', 
                  'store is currently unavailable',
                  'sorry, this store is currently unavailable',
                  'store temporarily closed',
                  'shop temporarily closed'
                ];
                
                const hasCriticalUnavailabilityMessage = criticalUnavailabilityMessages.some(pattern => 
                  pageText.includes(pattern.toLowerCase()) || titleText.includes(pattern.toLowerCase())
                );
                
                // NEVER skip sites with critical unavailability messages
                if (hasCriticalUnavailabilityMessage) {
                  console.log(`🚨 ${website.name}: CRITICAL UNAVAILABILITY MESSAGE DETECTED - FORCING MANUAL REVIEW`);
                  const detectedMessage = criticalUnavailabilityMessages.find(pattern => 
                    pageText.includes(pattern.toLowerCase()) || titleText.includes(pattern.toLowerCase())
                  );
                  console.log(`   - Detected message: "${detectedMessage}"`);
                  console.log(`   - This overrides any pricing/functionality detection`);
                  
                  // MANUAL REVIEW LOGGING: Critical unavailability message
                  console.log('\n🚨 MANUAL REVIEW DECISION: CRITICAL UNAVAILABILITY MESSAGE');
                  console.log(`🏷️ Site: ${website.name}`);
                  console.log(`🔗 URL: ${website.url}`);
                  console.log(`📝 Reason: Critical unavailability message detected`);
                  console.log(`🎯 Detected Message: "${detectedMessage}"`);
                  console.log(`📊 Content Length: ${pageText.length} characters`);
                  console.log(`📄 Page Title: "${pageTitle}"`);
                  console.log(`⚖️ Decision: FORCE FLAG - Critical message overrides all functionality`);
                  console.log('='.repeat(50));
                  
                  // Force immediate flagging
                  unavailableWebsites.push({
                    name: website.name,
                    url: website.url,
                    pattern: detectedMessage
                  });
                  
                  // Display running list
                  displayRunningFlaggedList();
                  
                  // Open in new tab for manual review
                  const newPage = await context.newPage();
                  await newPage.goto(website.url);
                  console.log(`📑 FORCED: Opened ${website.name} in new tab for critical unavailability message`);
                  await page.bringToFront();
                  continue;
                }
                
                // ENHANCED LOGIC: Early exit for functional sites with better Shopify handling
                // Enhanced for hotels: also check hotel booking features and pricing
                
                // ENHANCED FUNCTIONAL SITE PROTECTION
                // Strong evidence: pricing + shopping features, OR percentage off
                const hasStrongFunctionalEvidence = (hasAnyPricing && hasFunctionalFeatures) || hasPercentageOff;
                
                // Good evidence: pricing OR shopping features (for non-Shopify)
                const hasGoodFunctionalEvidence = !isShopifySite && (hasAnyPricing || hasFunctionalFeatures);
                
                // Basic evidence: just pricing OR just shopping features
                const hasBasicFunctionalEvidence = hasAnyPricing || hasFunctionalFeatures;
                
                // Determine protection level
                const protectionLevel = hasStrongFunctionalEvidence ? 'STRONG' : 
                                      hasGoodFunctionalEvidence ? 'GOOD' : 
                                      hasBasicFunctionalEvidence ? 'BASIC' : 'NONE';
                
                // Strong and Good protection: skip ALL pattern checking unless store-critical patterns
                if ((hasStrongFunctionalEvidence || hasGoodFunctionalEvidence) && !hasStrongUnavailabilityPattern) {
                  let siteType = 'E-COMMERCE';
                  if (isHotelSite) siteType = 'HOTEL';
                  else if (isTravelSite) siteType = 'TRAVEL';
                  else if (isTicketSite) siteType = 'TICKET/EVENT';
                  
                  // Enhanced status reporting with protection level
                  if (hasUnavailabilityPattern) {
                    console.log(`✅ ${website.name}: ${siteType} site has ${protectionLevel} protection and only weak unavailability pattern "${foundUnavailabilityPattern}" - considering available`);
                  } else {
                    console.log(`✅ ${website.name}: ${siteType} site has ${protectionLevel} protection and no unavailability patterns - definitely available`);
                  }
                  
                  console.log(`🛡️ PROTECTION LEVEL: ${protectionLevel}`);
                  console.log(`🔍 EVIDENCE: Pricing(${hasAnyPricing}), Features(${hasFunctionalFeatures}), PercentOff(${hasPercentageOff})`);
                  console.log(`📊 CRITERIA: Strong(${hasStrongFunctionalEvidence}), Good(${hasGoodFunctionalEvidence}), Basic(${hasBasicFunctionalEvidence})`);
                  if (hasUnavailabilityPattern) {
                    console.log(`⚠️ WEAK PATTERN IGNORED: "${foundUnavailabilityPattern}"`);
                  }
                  
                  let detectionType = 'e-commerce';
                  if (isHotelSite) detectionType = 'hotel booking';
                  else if (isTravelSite) detectionType = 'travel booking';
                  else if (isTicketSite) detectionType = 'ticket booking';
                  
                  console.log(`⏭️ SKIPPING: ${website.name} - considered functional based on ${detectionType} detection`);
                  continue; // Skip all unavailability checks
                }
                
                // BASIC protection: Sites with basic functionality get protection against false positives
                if (hasBasicFunctionalEvidence && !hasStrongUnavailabilityPattern) {
                  console.log(`🛡️ ${website.name}: Has BASIC functional protection - will only flag for severe problems`);
                  console.log(`🔍 EVIDENCE: Pricing(${hasAnyPricing}), Features(${hasFunctionalFeatures})`);
                  
                  // Only check for VERY severe patterns, skip false-positive prone patterns
                  const severePatternsOnly = [
                    'this store is unavailable', 'store is currently unavailable', 'sorry, this store is currently unavailable',
                    'store temporarily closed', 'shop temporarily closed', 'website temporarily unavailable',
                    'site temporarily unavailable', 'this website is for sale', 'this domain is for sale',
                    'parked domain', 'website coming soon', 'site coming soon', 'this website is coming soon', 'this site is coming soon', 'under construction',
                    'website maintenance mode', 'site maintenance mode', 'down for maintenance', 'site offline', 'website offline',
                    'website suspended', 'account suspended', 'site not found', 'page not found'
                  ];
                  
                  let foundSeverePattern = null;
                  for (const pattern of severePatternsOnly) {
                    if (pageText.includes(pattern.toLowerCase()) || titleText.includes(pattern.toLowerCase())) {
                      foundSeverePattern = pattern;
                      break;
                    }
                  }
                  
                  if (!foundSeverePattern) {
                    console.log(`✅ ${website.name}: Has basic functionality and no severe problems - considering available`);
                    console.log(`⏭️ BASIC PROTECTION SKIP: ${website.name} - functional with no severe issues`);
                    continue; // Skip pattern checking for basic functional sites without severe problems
                  } else {
                    console.log(`🚨 ${website.name}: Has basic functionality BUT severe pattern detected: "${foundSeverePattern}"`);
                    console.log(`   - Will continue with full pattern analysis due to severe issue`);
                  }
                }
                
                // For Shopify sites, only skip if they have VERY strong indicators of functionality
                if (isShopifySite && (hasAnyPricing || hasFunctionalFeatures || hasPercentageOff) && !hasUnavailabilityPattern) {
                  // Require more evidence for Shopify sites (percentage off codes are strong indicators)
                  const hasStrongShoppingEvidence = (pageText.includes('add to cart') && pageText.includes('checkout') && hasPricing) || hasPercentageOff;
                  const hasStrongHotelEvidence = (hasHotelBookingFeatures && hasHotelPricing) || hasPercentageOff;
                  const hasStrongTravelEvidence = (hasTravelBookingFeatures && hasTravelPricing) || hasPercentageOff;
                  const hasStrongTicketEvidence = (hasTicketBookingFeatures && hasTicketPricing) || hasPercentageOff;
                  const hasStrongEvidence = hasStrongShoppingEvidence || hasStrongHotelEvidence || hasStrongTravelEvidence || hasStrongTicketEvidence;
                  
                  if (hasStrongEvidence) {
                    let evidenceType = 'shopping';
                    if (hasStrongHotelEvidence) evidenceType = 'hotel booking';
                    else if (hasStrongTravelEvidence) evidenceType = 'travel booking';
                    else if (hasStrongTicketEvidence) evidenceType = 'ticket booking';
                    
                    console.log(`✅ ${website.name}: Shopify site with strong ${evidenceType} evidence - considering available`);
                    console.log(`⏭️ SKIPPING: ${website.name} - Shopify site with strong evidence`);
                    continue;
                  } else {
                    console.log(`🛍️ ${website.name}: Shopify site with some functionality but insufficient evidence - will check patterns`);
                  }
                }
                
                // Special case: Check for minimal content sites (like wearwiz.com)
                const domain = new URL(website.url).hostname.replace('www.', '');
                const hasMinimalContent = pageText.trim().length < 300;
                const hasOnlyDomainTitle = titleText === domain || titleText === `www.${domain}` || titleText.includes(domain);
                const hasNoRealContent = !pageText.includes('shop') && !pageText.includes('buy') && 
                                         !pageText.includes('product') && !pageText.includes('store') &&
                                         !pageText.includes('welcome') && !pageText.includes('home') &&
                                         !pageText.includes('about') && !pageText.includes('contact');
                
                if (hasMinimalContent && (hasOnlyDomainTitle || hasNoRealContent)) {
                  console.log(`🔍 Minimal content detected - likely unavailable`);
                  foundPattern = 'minimal content - likely unavailable';
                } else {
                  // Regular pattern checking with enhanced context detection
                  for (const pattern of unavailabilityPatterns) {
                    const patternLower = pattern.toLowerCase();
                    
                    // Check if pattern exists in page content or title
                    const inPageText = pageText.includes(patternLower);
                    const inTitleText = titleText.includes(patternLower);
                    
                    if (inPageText || inTitleText) {
                      // Enhanced context checking for page text patterns
                      if (inPageText) {
                        const patternIndex = pageText.indexOf(patternLower);
                        const inJsContext = isInJavaScriptContext(pageText, patternLower, patternIndex);
                        
                        if (inJsContext) {
                          console.log(`🛡️ Pattern "${pattern}" found but in JavaScript/JSON context - ignoring false positive`);
                          continue;
                        }
                      }
                      
                      // Critical patterns that should NEVER be skipped (even if functional)
                      const isCriticalPattern = patternLower.includes('store is unavailable') || 
                                              patternLower.includes('store is currently unavailable') ||
                                              patternLower.includes('sorry, this store is currently unavailable') ||
                                              patternLower.includes('store temporarily closed') ||
                                              patternLower.includes('shop temporarily closed') ||
                                              patternLower.includes('website temporarily unavailable') ||
                                              patternLower.includes('site temporarily unavailable') ||
                                              patternLower.includes('password protected site') || 
                                              patternLower.includes('suspended') || 
                                              patternLower.includes('offline') ||
                                              patternLower.includes('website maintenance mode') ||
                                              patternLower.includes('site maintenance mode') ||
                                              patternLower.includes('site maintenance') ||
                                              patternLower.includes('website maintenance') ||
                                              patternLower.includes('website coming soon') ||
                                              patternLower.includes('site coming soon') ||
                                              patternLower.includes('this website is coming soon') ||
                                              patternLower.includes('this site is coming soon') ||
                                              patternLower.includes('under construction') ||
                                              patternLower.includes('for sale');
                      
                      // For non-critical patterns, also check if site has strong functionality
                      if (!isCriticalPattern && (hasAnyPricing || hasFunctionalFeatures || hasPercentageOff)) {
                        console.log(`🛡️ Pattern "${pattern}" found but site has strong functional features - likely false positive, ignoring`);
                        continue;
                      }
                      
                      // Only skip non-critical patterns that might be false positives
                      if (!isCriticalPattern) {
                        console.log(`⚠️ Pattern "${pattern}" found but might be false positive - skipping`);
                        continue;
                      }
                      
                      foundPattern = pattern;
                      break;
                    }
                  }
                }
                
                if (foundPattern) {
                  console.log(`🚨 UNAVAILABILITY DETECTED: "${foundPattern}"`);
                  
                  // Special logging for sites that have pricing but are still flagged
                  if (hasAnyPricing || hasFunctionalFeatures || hasPercentageOff) {
                    let siteType = 'E-COMMERCE';
                    if (isHotelSite) siteType = 'HOTEL';
                    else if (isTravelSite) siteType = 'TRAVEL';
                    else if (isTicketSite) siteType = 'TICKET/EVENT';
                    
                    console.log(`🤔 ${website.name}: ${siteType} site FLAGGED despite having functional features!`);
                    console.log(`   - Standard pricing: ${hasPricing}`);
                    console.log(`   - Hotel pricing: ${hasHotelPricing}`);
                    console.log(`   - Travel pricing: ${hasTravelPricing}`);
                    console.log(`   - Ticket pricing: ${hasTicketPricing}`);
                    console.log(`   - Shopping features: ${hasShoppingFeatures}`);
                    console.log(`   - Hotel booking features: ${hasHotelBookingFeatures}`);
                    console.log(`   - Travel booking features: ${hasTravelBookingFeatures}`);
                    console.log(`   - Ticket booking features: ${hasTicketBookingFeatures}`);
                    console.log(`   - Percentage off: ${hasPercentageOff}`);
                    console.log(`   - Pattern found: "${foundPattern}"`);
                    console.log(`   - Strong pattern: ${hasStrongUnavailabilityPattern}`);
                  }
                  
                  // MANUAL REVIEW LOGGING: Regular unavailability pattern
                  console.log('\n🚨 MANUAL REVIEW DECISION: UNAVAILABILITY PATTERN DETECTED');
                  console.log(`🏷️ Site: ${website.name}`);
                  console.log(`🔗 URL: ${website.url}`);
                  console.log(`📝 Reason: Unavailability pattern found`);
                  console.log(`🎯 Detected Pattern: "${foundPattern}"`);
                  console.log(`📊 Content Length: ${pageText.length} characters`);
                  console.log(`📄 Page Title: "${pageTitle}"`);
                  
                  // Check if this site has functionality but was still flagged
                  if (hasAnyPricing || hasFunctionalFeatures || hasPercentageOff) {
                    console.log(`❗ ATTENTION: Site has functional features but was flagged anyway!`);
                    console.log(`   💰 Has Pricing: ${hasAnyPricing} (Standard: ${hasPricing}, Hotel: ${hasHotelPricing}, Travel: ${hasTravelPricing}, Ticket: ${hasTicketPricing})`);
                    console.log(`   🛒 Has Shopping Features: ${hasShoppingFeatures}`);
                    console.log(`   🏨 Has Hotel Features: ${hasHotelBookingFeatures}`);
                    console.log(`   ✈️ Has Travel Features: ${hasTravelBookingFeatures}`);
                    console.log(`   🎫 Has Ticket Features: ${hasTicketBookingFeatures}`);
                    console.log(`   💸 Has Percentage Off: ${hasPercentageOff}`);
                    console.log(`   🚨 This might be a FALSE POSITIVE that needs investigation!`);
                  } else {
                    console.log(`✅ No functional features detected - flagging appears correct`);
                  }
                  
                  console.log(`⚖️ Decision: FLAG FOR MANUAL REVIEW`);
                  console.log('='.repeat(50));
                  
                  unavailableWebsites.push({
                    name: website.name,
                    url: website.url,
                    pattern: foundPattern
                  });
                  
                  // Display running list
                  displayRunningFlaggedList();
                  
                  // Smart tab opening: Only open for genuinely problematic sites
                  const shouldOpenTab = foundPattern.includes('unavailable') || 
                                       foundPattern.includes('suspended') || 
                                       foundPattern.includes('offline') ||
                                       foundPattern.includes('maintenance') ||
                                       foundPattern.includes('not found') ||
                                       foundPattern.includes('error') ||
                                       foundPattern.includes('website coming soon') ||
                                       foundPattern.includes('site coming soon') ||
                                       foundPattern.includes('construction');
                  
                  if (shouldOpenTab) {
                    try {
                      console.log(`🚨 OPENING TAB: ${website.name} requires manual verification for "${foundPattern}"`);
                      const newPage = await context.newPage();
                      await newPage.goto(website.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
                      console.log(`📑 TAB OPENED: ${website.name} - Manual review needed`);
                  await page.bringToFront();
                    } catch (tabError) {
                      console.log(`⚠️ Tab opening failed for ${website.name}: ${tabError.message}`);
                    }
                  } else {
                    console.log(`📋 LOGGED ONLY: ${website.name} flagged for "${foundPattern}" - no tab needed for minor issue`);
                  }
                  
                } else {
                  // FINAL SAFETY NET: Check one more time if this should have been force flagged
                  const finalSafetyNetSites = ['gameboard', 'fanrek'];
                  const shouldHaveBeenForceFlag = finalSafetyNetSites.some(site => website.name.toLowerCase().includes(site) || website.url.toLowerCase().includes(site));
                  
                  if (shouldHaveBeenForceFlag) {
                    console.log(`🚨🚨🚨 FINAL SAFETY NET: ${website.name} should have been force flagged but wasn't!`);
                    console.log(`   - This is a critical error - forcing immediate flagging NOW`);
                    
                    // Emergency flagging
                    unavailableWebsites.push({
                      name: website.name,
                      url: website.url,
                      pattern: 'emergency catch - should have been force flagged'
                    });
                    
                    // Display running list
                    displayRunningFlaggedList();
                    
                    // Emergency tab opening
                    try {
                      const emergencyPage = await context.newPage();
                      await emergencyPage.goto(website.url);
                      console.log(`📑 EMERGENCY OPENED: ${website.name} in new tab`);
                      await page.bringToFront();
                    } catch (emergencyError) {
                      console.log(`⚠️ Emergency tab failed but site flagged: ${emergencyError.message}`);
                    }
                  } else {
                  // FINAL CHECK: Only flag for SEVERE problematic indicators if NO functionality detected
                  if (!hasAnyPricing && !hasFunctionalFeatures && !hasPercentageOff) {
                    const severeProblematicIndicators = [
                      // Only the most obvious error indicators
                      'site not found', 'website not found', '404 error', 'error 404',
                      'server error', 'site offline', 'website offline', 
                      'suspended', 'domain expired', 'parked domain',
                      'this website is for sale', 'this domain is for sale',
                      'website coming soon', 'site coming soon', 'under construction'
                    ];

                    const foundSevereIndicators = severeProblematicIndicators.filter(indicator => 
                      pageText.includes(indicator.toLowerCase()) || titleText.includes(indicator.toLowerCase())
                    );

                    // Also check for truly minimal suspicious content
                    const hasTrulyMinimalContent = pageText.trim().length < 300 && (
                      titleText.includes('error') || 
                      titleText.includes('not found') ||
                      pageText.includes('apache') ||
                      pageText.includes('nginx')
                    );

                    if (foundSevereIndicators.length > 0 || hasTrulyMinimalContent) {
                      const detectedPattern = foundSevereIndicators.length > 0 
                        ? foundSevereIndicators[0] 
                        : 'minimal error content detected';
                      
                      // MANUAL REVIEW LOGGING: Severe problem with no functionality
                      console.log('\n🚨 MANUAL REVIEW DECISION: SEVERE PROBLEM (NO FUNCTIONALITY)');
                      console.log(`🏷️ Site: ${website.name}`);
                      console.log(`🔗 URL: ${website.url}`);
                      console.log(`📝 Reason: Severe problem detected with no functional features`);
                      console.log(`🎯 Detected Pattern: "${detectedPattern}"`);
                      console.log(`📊 Content Length: ${pageText.length} characters`);
                      console.log(`📄 Page Title: "${pageTitle}"`);
                      console.log(`💰 Has Any Pricing: ${hasAnyPricing}`);
                      console.log(`🛒 Has Functional Features: ${hasFunctionalFeatures}`);
                      console.log(`💸 Has Percentage Off: ${hasPercentageOff}`);
                      console.log(`⚖️ Decision: FLAG - No functionality + severe problems = genuinely broken`);
                      console.log('='.repeat(50));
                      
                      unavailableWebsites.push({
                        name: website.name,
                        url: website.url,
                        pattern: detectedPattern
                      });
                      
                      // Display running list
                      displayRunningFlaggedList();
                      
                      const newPage = await context.newPage();
                      await newPage.goto(website.url);
                      console.log(`📑 OPENED: ${website.name} in new tab for manual review`);
                      await page.bringToFront();
                    } else {
                      console.log(`✅ Available: ${website.name} (no severe problems detected)`);
                    }
                  } else {
                    console.log(`✅ Available: ${website.name} (has functional features)`);
                  }
                  }
                }
                
              } catch (error) {
                console.log(`❌ Error checking ${website.name}: ${error.message}`);
                
                // Check if it's a loading error that might indicate unavailability
                if (error.message.includes('ERR_ABORTED') || 
                    error.message.includes('ERR_FAILED') ||
                    error.message.includes('ERR_TIMED_OUT') ||
                    error.message.includes('ERR_CONNECTION_REFUSED') ||
                    error.message.includes('ERR_NAME_NOT_RESOLVED')) {
                  
                  console.log(`🚨 NETWORK ERROR - Likely unavailable website`);
                  unavailableWebsites.push({
                    name: website.name,
                    url: website.url,
                    pattern: `network error: ${error.message.split('\n')[0]}`
                  });
                  
                  // Display running list
                  displayRunningFlaggedList();
                  
                  console.log(`📑 Added ${website.name} to unavailable list due to network error`);
                }
                
                // Continue to next website
              }
            }
            
          } catch (error) {
            console.log(`💥 Fatal error during website checking: ${error.message}`);
          }
          
          // Final results summary
          console.log('\n' + '🎯'.repeat(50));
          console.log('🎯 FINAL RESULTS SUMMARY');
          console.log('🎯'.repeat(50));
          console.log(`📊 Total websites checked: ${checkedCount}`);
          console.log(`🚨 Unavailable websites found: ${unavailableWebsites.length}`);
          console.log('');
          
          // Show all checked websites at the end
          displayCheckedWebsitesList();
          
          if (unavailableWebsites.length > 0) {
            console.log('📋 COMPLETE MANUAL REVIEW LOG:');
            console.log('🎯 All sites left open for manual review with reasons');
            console.log('');
            unavailableWebsites.forEach((site, index) => {
              console.log(`📑 ${index + 1}. ${site.name}`);
              console.log(`   🔗 URL: ${site.url}`);
              console.log(`   🎯 Reason: "${site.pattern}"`);
              console.log('   ❓ Review: Check if this site actually has functional features that were missed');
              console.log('');
            });
            
            console.log('🔍 PATTERN ANALYSIS:');
            const patternCounts = {};
            unavailableWebsites.forEach(site => {
              patternCounts[site.pattern] = (patternCounts[site.pattern] || 0) + 1;
            });
            
            Object.entries(patternCounts).forEach(([pattern, count]) => {
              console.log(`   📊 "${pattern}": ${count} site(s)`);
            });
            console.log('');
            
            console.log('🌐 Review the opened tabs for manual verification');
            console.log('📝 NO Excel file will be automatically created');
            console.log('👀 Manually review each tab to confirm unavailability');
          } else {
            console.log('✅ All websites appear to be available!');
          }
          
          console.log('🎯'.repeat(50));
          console.log('⏸️ Test paused - Click RESUME to close browser or STOP to end');
          await page.pause();
          
          // Close browser
          await browser.close();
        });
      });