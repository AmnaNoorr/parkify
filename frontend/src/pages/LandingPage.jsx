import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './LandingPage.css';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  const heroRef = useRef(null);
  const featuresRef = useRef(null);
  const stepsRef = useRef(null);
  const statsRef = useRef(null);

  useEffect(() => {
    // Hero animations
    const heroTimeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
    heroTimeline
      .from('.hero-badge', { opacity: 0, y: 30, duration: 0.8 })
      .from('.hero-title', { opacity: 0, y: 50, duration: 1 }, '-=0.4')
      .from('.hero-subtitle', { opacity: 0, y: 30, duration: 0.8 }, '-=0.6')
      .from('.hero-cta', { opacity: 0, y: 30, duration: 0.8 }, '-=0.4')
      .from('.hero-car-img', { opacity: 0, scale: 0.8, duration: 1 }, '-=0.8');

    // Feature cards animation
    gsap.from('.feature-card', {
      scrollTrigger: {
        trigger: '.features-grid',
        start: 'top 80%',
        toggleActions: 'play none none reverse',
      },
      opacity: 0,
      y: 60,
      stagger: 0.2,
      duration: 0.8,
      ease: 'power3.out',
    });

    // Steps animation
    gsap.from('.step-item', {
      scrollTrigger: {
        trigger: '.steps-container',
        start: 'top 70%',
        toggleActions: 'play none none reverse',
      },
      opacity: 0,
      x: -50,
      stagger: 0.3,
      duration: 0.8,
      ease: 'power3.out',
    });

    // Stats counter animation
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach((stat) => {
      const target = parseInt(stat.getAttribute('data-target'));
      gsap.from(stat, {
        scrollTrigger: {
          trigger: '.landing-stats',
          start: 'top 70%',
          toggleActions: 'play none none reverse',
        },
        textContent: 0,
        duration: 2,
        ease: 'power1.out',
        snap: { textContent: 1 },
        onUpdate: function () {
          stat.textContent = Math.ceil(stat.textContent) + (stat.getAttribute('data-suffix') || '');
        },
      });
    });

    // Cleanup
    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="landing-hero" ref={heroRef}>
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-badge">🚀 AI-Powered Parking Solution</div>
            <h1 className="hero-title">
              Smart Parking
              <br />
              Made Simple
            </h1>
            <p className="hero-subtitle">
              Transform your city's parking infrastructure with AI-driven insights, real-time availability,
              and seamless user experience. The future of urban mobility starts here.
            </p>
            <div className="hero-cta">
              <Link to="/register" className="hero-btn hero-btn-primary">
                Get Started Free →
              </Link>
              <Link to="/explore" className="hero-btn hero-btn-secondary">
                Explore Map
              </Link>
            </div>
          </div>
          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800&q=80"
              alt="Smart parking with modern car"
              className="hero-car-img"
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="landing-features" ref={featuresRef}>
        <div className="section-header">
          <div className="section-badge">✨ Features</div>
          <h2 className="section-title">AI-Powered Intelligence</h2>
          <p className="section-subtitle">
            Leverage cutting-edge technology to optimize parking operations and enhance user experience
          </p>
        </div>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🤖</div>
            <h3 className="feature-title">AI Demand Prediction</h3>
            <p className="feature-description">
              Machine learning algorithms predict parking demand patterns, helping you optimize space allocation
              and pricing strategies in real-time.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🎯</div>
            <h3 className="feature-title">Smart Recommendations</h3>
            <p className="feature-description">
              Personalized parking suggestions based on user preferences, location, and real-time availability
              to save time and reduce congestion.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📸</div>
            <h3 className="feature-title">License Plate OCR</h3>
            <p className="feature-description">
              Automated license plate recognition for seamless entry/exit, violation detection, and enhanced
              security across all facilities.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3 className="feature-title">Real-Time Analytics</h3>
            <p className="feature-description">
              Comprehensive dashboards with live occupancy rates, revenue tracking, and performance metrics
              for data-driven decisions.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🗺️</div>
            <h3 className="feature-title">Interactive Maps</h3>
            <p className="feature-description">
              Beautiful, responsive maps showing real-time parking availability, facility details, and
              navigation assistance.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3 className="feature-title">Instant Reservations</h3>
            <p className="feature-description">
              Book parking spots in advance with flexible cancellation policies and automated payment
              processing for hassle-free experience.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="landing-how-it-works" ref={stepsRef}>
        <div className="section-header">
          <div className="section-badge">🔄 Process</div>
          <h2 className="section-title">How It Works</h2>
          <p className="section-subtitle">
            Get started in minutes with our simple, intuitive platform
          </p>
        </div>
        <div className="steps-container">
          <div className="step-item">
            <div className="step-number">1</div>
            <div className="step-content">
              <h3>Search & Discover</h3>
              <p>
                Use our intelligent search to find available parking spots near your destination. Filter by
                price, distance, amenities, and more to find the perfect spot.
              </p>
            </div>
          </div>
          <div className="step-item">
            <div className="step-number">2</div>
            <div className="step-content">
              <h3>Reserve Your Spot</h3>
              <p>
                Book your parking space instantly with just a few clicks. Get confirmation immediately and
                receive navigation assistance to your reserved spot.
              </p>
            </div>
          </div>
          <div className="step-item">
            <div className="step-number">3</div>
            <div className="step-content">
              <h3>Park & Pay</h3>
              <p>
                Drive to your reserved spot, park with confidence, and pay seamlessly through the app. Our
                automated system handles everything for a contactless experience.
              </p>
            </div>
          </div>
          <div className="step-item">
            <div className="step-number">4</div>
            <div className="step-content">
              <h3>Track & Manage</h3>
              <p>
                Monitor your parking session in real-time, extend if needed, and receive notifications before
                your time expires. Complete transparency at every step.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="landing-stats" ref={statsRef}>
        <div className="section-header">
          <h2 className="section-title" style={{ color: 'white' }}>
            Trusted by Cities Worldwide
          </h2>
          <p className="section-subtitle" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
            Join thousands of satisfied users and facility managers
          </p>
        </div>
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-number" data-target="50000" data-suffix="+">
              50,000+
            </div>
            <div className="stat-label">Active Users</div>
          </div>
          <div className="stat-item">
            <div className="stat-number" data-target="500" data-suffix="+">
              500+
            </div>
            <div className="stat-label">Parking Facilities</div>
          </div>
          <div className="stat-item">
            <div className="stat-number" data-target="98" data-suffix="%">
              98%
            </div>
            <div className="stat-label">Customer Satisfaction</div>
          </div>
          <div className="stat-item">
            <div className="stat-number" data-target="1000000" data-suffix="+">
              1M+
            </div>
            <div className="stat-label">Parking Sessions</div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-cta">
        <div className="cta-content">
          <h2 className="cta-title">Ready to Transform Your Parking Experience?</h2>
          <p className="cta-subtitle">
            Join the smart parking revolution today. Get started in minutes with our easy-to-use platform.
          </p>
          <div className="hero-cta">
            <Link to="/register" className="hero-btn hero-btn-primary">
              Create Free Account →
            </Link>
            <Link to="/login" className="hero-btn hero-btn-secondary" style={{ color: '#667eea', borderColor: '#667eea' }}>
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4>Smart Parking</h4>
            <p style={{ color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.6 }}>
              AI-powered parking management system for modern cities. Making parking simple, efficient, and
              stress-free.
            </p>
          </div>
          <div className="footer-section">
            <h4>Product</h4>
            <ul>
              <li>
                <Link to="/explore">Explore Map</Link>
              </li>
              <li>
                <Link to="/register">Get Started</Link>
              </li>
              <li>
                <a href="#features">Features</a>
              </li>
              <li>
                <a href="#pricing">Pricing</a>
              </li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Company</h4>
            <ul>
              <li>
                <a href="#about">About Us</a>
              </li>
              <li>
                <a href="#contact">Contact</a>
              </li>
              <li>
                <a href="#careers">Careers</a>
              </li>
              <li>
                <a href="#blog">Blog</a>
              </li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Legal</h4>
            <ul>
              <li>
                <a href="#privacy">Privacy Policy</a>
              </li>
              <li>
                <a href="#terms">Terms of Service</a>
              </li>
              <li>
                <a href="#cookies">Cookie Policy</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 Smart City Parking. All rights reserved. Built for DevCon 2026.</p>
        </div>
      </footer>
    </div>
  );
}
