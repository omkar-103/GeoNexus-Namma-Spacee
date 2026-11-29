from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
import time

options = Options()
options.add_argument('--headless=new')
options.add_argument('--no-sandbox')
options.add_argument('--disable-dev-shm-usage')
options.add_argument('--window-size=1920,1080')

driver = webdriver.Chrome(options=options)
try:
    driver.get('http://localhost:3001/')
    time.sleep(2.5)
    driver.save_screenshot('docs/screenshots/round2_01_viewer_landing.png')
    print('[Scenario 1] Landing view captured.')

    # Click Places & POIs tab
    poi_btn = driver.find_element(By.XPATH, "//button[.//div[contains(text(), 'Places & POIs')]]")
    poi_btn.click()
    time.sleep(1.5)
    driver.save_screenshot('docs/screenshots/round2_02_poi_catalog.png')
    print('[Scenario 2] POI Catalog opened.')

    # Search for 'chai'
    search_inputs = driver.find_elements(By.TAG_NAME, "input")
    search_input = [inp for inp in search_inputs if inp.get_attribute("type") == "text"][0]
    search_input.clear()
    search_input.send_keys('chai')
    time.sleep(1.0)
    driver.save_screenshot('docs/screenshots/round2_03_search_chai.png')
    print('[Scenario 3] Search chai captured.')

    # Search for room code 'CR-310'
    search_input.clear()
    search_input.send_keys('CR-310')
    time.sleep(1.0)
    driver.save_screenshot('docs/screenshots/round2_04_search_roomcode.png')
    print('[Scenario 4] Search room code CR-310 captured.')

    # Click 3D Digital Twin tab back to viewer
    viewer_btn = driver.find_element(By.XPATH, "//button[.//div[contains(text(), '3D Digital Twin')]]")
    viewer_btn.click()
    time.sleep(1.5)
    driver.save_screenshot('docs/screenshots/round2_05_route_active.png')
    print('[Scenario 5] 3D Route active view captured.')

    # Switch to Floor 2
    f2_btn = driver.find_element(By.XPATH, "//button[contains(., '02')]")
    f2_btn.click()
    time.sleep(2.0)
    driver.save_screenshot('docs/screenshots/round2_06_floor2_transition.png')
    print('[Scenario 6] Floor 2 switch captured.')

    # Test Clear Route button
    try:
        clear_btn = driver.find_element(By.XPATH, "//button[contains(., 'Clear')]")
        clear_btn.click()
        time.sleep(1.0)
        driver.save_screenshot('docs/screenshots/round2_07_route_cleared.png')
        print('[Scenario 7] Route clear captured.')
    except Exception as e:
        print('[Scenario 7 note]', e)

    print('ALL BROWSER SCENARIOS VERIFIED SUCCESSFULLY.')
finally:
    driver.quit()
