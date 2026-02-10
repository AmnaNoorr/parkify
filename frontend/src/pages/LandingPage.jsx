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
    const heroTimeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
    heroTimeline
      .from('.hero-badge', { opacity: 0, y: 30, duration: 0.8 })
      .from('.hero-title', { opacity: 0, y: 50, duration: 1 }, '-=0.4')
      .from('.hero-subtitle', { opacity: 0, y: 30, duration: 0.8 }, '-=0.6')
      .from('.hero-cta', { opacity: 0, y: 30, duration: 0.8 }, '-=0.4')
      .from('.hero-car-img', { opacity: 0, scale: 0.8, duration: 1 }, '-=0.8');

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

    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach((stat) => {
      const target = parseInt(stat.getAttribute('data-target'), 10);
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

    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return (
    <div className="landing-page">
      <section className="landing-hero" ref={heroRef}>
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-badge">AI-Powered Parking Solution</div>
            <h1 className="hero-title">
              Smart Parking
              <br />
              Made Simple
            </h1>
            <p className="hero-subtitle">
              Transform your city's parking infrastructure with AI-driven insights, real-time availability,
              and a seamless user experience.
            </p>
            <div className="hero-cta">
              <Link to="/register" className="hero-btn hero-btn-primary">
                Get Started Free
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

      <section className="landing-features" ref={featuresRef}>
        <div className="section-header">
          <div className="section-badge">Features</div>
          <h2 className="section-title">AI-Powered Intelligence</h2>
          <p className="section-subtitle">
            Leverage cutting-edge technology to optimize parking operations and enhance user experience.
          </p>
        </div>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">AI</div>
            <h3 className="feature-title">AI Demand Prediction</h3>
            <p className="feature-description">
              Machine learning models forecast parking demand patterns, helping you optimize space allocation
              and pricing in real time.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">SR</div>
            <h3 className="feature-title">Smart Recommendations</h3>
            <p className="feature-description">
              Personalized parking suggestions based on preferences, location, and live availability to save
              time and reduce congestion.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">OCR</div>
            <h3 className="feature-title">License Plate OCR</h3>
            <p className="feature-description">
              Automated license plate recognition for seamless entry, violation detection, and enhanced
              security across facilities.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">RT</div>
            <h3 className="feature-title">Real-Time Analytics</h3>
            <p className="feature-description">
              Live occupancy rates, revenue tracking, and performance metrics for data-driven decisions.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">MAP</div>
            <h3 className="feature-title">Interactive Maps</h3>
            <p className="feature-description">
              Responsive maps showing availability, facility details, and navigation assistance.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">RS</div>
            <h3 className="feature-title">Instant Reservations</h3>
            <p className="feature-description">
              Reserve parking spots in advance with flexible cancellation and automated payments.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-how-it-works" ref={stepsRef}>
        <div className="section-header">
          <div className="section-badge">Process</div>
          <h2 className="section-title">How It Works</h2>
          <p className="section-subtitle">Get started in minutes with a simple, intuitive platform.</p>
        </div>
        <div className="steps-container">
          <div className="step-item">
            <div className="step-number">1</div>
            <div className="step-content">
              <h3>Search and Discover</h3>
              <p>
                Use intelligent search to find available parking near your destination. Filter by price,
                distance, and amenities to find the best spot.
              </p>
            </div>
          </div>
          <div className="step-item">
            <div className="step-number">2</div>
            <div className="step-content">
              <h3>Reserve Your Spot</h3>
              <p>
                Book instantly with a few clicks. Receive confirmation and navigation assistance right away.
              </p>
            </div>
          </div>
          <div className="step-item">
            <div className="step-number">3</div>
            <div className="step-content">
              <h3>Park and Pay</h3>
              <p>
                Arrive, park with confidence, and pay seamlessly through the app for a contactless experience.
              </p>
            </div>
          </div>
          <div className="step-item">
            <div className="step-number">4</div>
            <div className="step-content">
              <h3>Track and Manage</h3>
              <p>
                Monitor your session in real time, extend when needed, and receive reminders before it ends.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-stats" ref={statsRef}>
        <div className="section-header">
          <h2 className="section-title" style={{ color: 'white' }}>
            Trusted by Cities Worldwide
          </h2>
          <p className="section-subtitle" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
            Join thousands of satisfied users and facility managers.
          </p>
        </div>
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-number" data-target="50000" data-suffix="+">50,000+</div>
            <div className="stat-label">Active Users</div>
          </div>
          <div className="stat-item">
            <div className="stat-number" data-target="500" data-suffix="+">500+</div>
            <div className="stat-label">Parking Facilities</div>
          </div>
          <div className="stat-item">
            <div className="stat-number" data-target="98" data-suffix="%">98%</div>
            <div className="stat-label">Customer Satisfaction</div>
          </div>
          <div className="stat-item">
            <div className="stat-number" data-target="1000000" data-suffix="+">1M+</div>
            <div className="stat-label">Parking Sessions</div>
          </div>
        </div>
      </section>

      <section className="landing-cta">
        <div className="cta-content">
          <h2 className="cta-title">Ready to Transform Your Parking Experience?</h2>
          <p className="cta-subtitle">
            Join the smart parking revolution today. Get started in minutes with our easy-to-use platform.
          </p>
          <div className="hero-cta">
            <Link to="/register" className="hero-btn hero-btn-primary">
              Create Free Account
            </Link>
            <Link to="/login" className="hero-btn hero-btn-secondary">
              Sign In
            </Link>
          </div>
        </div>
      </section>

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
              <li><Link to="/explore">Explore Map</Link></li>
              <li><Link to="/register">Get Started</Link></li>
              <li><a href="#features">Features</a></li>
              <li><a href="#pricing">Pricing</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Company</h4>
            <ul>
              <li><a href="#about">About Us</a></li>
              <li><a href="#contact">Contact</a></li>
              <li><a href="#careers">Careers</a></li>
              <li><a href="#blog">Blog</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Legal</h4>
            <ul>
              <li><a href="#privacy">Privacy Policy</a></li>
              <li><a href="#terms">Terms of Service</a></li>
              <li><a href="#cookies">Cookie Policy</a></li>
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
