// Diagnostic utilities for Supabase session issues
import { supabase } from '../lib/supabase';

export class SupabaseDiagnostics {
  /**
   * Comprehensive session diagnostics
   */
  static async runSessionDiagnostics(): Promise<{
    sessionStatus: string;
    userStatus: string;
    connectionStatus: string;
    tokenStatus: string;
    networkStatus: string;
    recommendations: string[];
    rawData: any;
  }> {
    const results = {
      sessionStatus: 'unknown',
      userStatus: 'unknown',
      connectionStatus: 'unknown',
      tokenStatus: 'unknown',
      networkStatus: 'unknown',
      recommendations: [] as string[],
      rawData: {} as any,
    };

    try {
      console.log('🔍 Starting Supabase session diagnostics...');

      // 1. Check current session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      results.rawData.session = { data: sessionData, error: sessionError };

      if (sessionError) {
        results.sessionStatus = 'error';
        results.recommendations.push(`Session error: ${sessionError.message}`);
        console.error('❌ Session error:', sessionError);
      } else if (sessionData.session) {
        results.sessionStatus = 'active';
        console.log('✅ Session found');
        
        // Check token expiry
        const expiresAt = sessionData.session.expires_at;
        const now = Math.floor(Date.now() / 1000);
        if (expiresAt && expiresAt < now) {
          results.tokenStatus = 'expired';
          results.recommendations.push('Token has expired - needs refresh');
        } else {
          results.tokenStatus = 'valid';
        }
      } else {
        results.sessionStatus = 'none';
        results.recommendations.push('No active session found');
      }

      // 2. Check user status
      const { data: userData, error: userError } = await supabase.auth.getUser();
      results.rawData.user = { data: userData, error: userError };

      if (userError) {
        results.userStatus = 'error';
        results.recommendations.push(`User error: ${userError.message}`);
        console.error('❌ User error:', userError);
      } else if (userData.user) {
        results.userStatus = 'authenticated';
        console.log('✅ User authenticated');
      } else {
        results.userStatus = 'unauthenticated';
        results.recommendations.push('User not authenticated');
      }

      // 3. Test database connection
      try {
        const { data: testData, error: testError } = await supabase
          .from('profiles')
          .select('count')
          .limit(1);
        
        results.rawData.dbTest = { data: testData, error: testError };

        if (testError) {
          results.connectionStatus = 'failed';
          results.recommendations.push(`Database connection failed: ${testError.message}`);
          console.error('❌ Database test failed:', testError);
        } else {
          results.connectionStatus = 'success';
          console.log('✅ Database connection successful');
        }
      } catch (dbError) {
        results.connectionStatus = 'error';
        results.recommendations.push(`Database connection error: ${dbError}`);
        console.error('❌ Database connection error:', dbError);
      }

      // 4. Test network connectivity
      try {
        const response = await fetch(import.meta.env.VITE_SUPABASE_URL + '/rest/v1/', {
          method: 'HEAD',
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
        });
        
        if (response.ok) {
          results.networkStatus = 'connected';
          console.log('✅ Network connectivity good');
        } else {
          results.networkStatus = 'issues';
          results.recommendations.push(`Network response: ${response.status} ${response.statusText}`);
        }
      } catch (networkError) {
        results.networkStatus = 'failed';
        results.recommendations.push(`Network error: ${networkError}`);
        console.error('❌ Network test failed:', networkError);
      }

      // 5. Generate specific recommendations
      if (results.sessionStatus === 'active' && results.connectionStatus === 'failed') {
        results.recommendations.push('Session exists but database calls fail - likely RLS policy issue');
      }
      
      if (results.tokenStatus === 'expired') {
        results.recommendations.push('Try refreshing the session with supabase.auth.refreshSession()');
      }
      
      if (results.networkStatus === 'failed') {
        results.recommendations.push('Check internet connection and Supabase service status');
      }

      console.log('🔍 Diagnostics complete:', results);
      return results;

    } catch (error) {
      console.error('❌ Diagnostics failed:', error);
      results.recommendations.push(`Diagnostics failed: ${error}`);
      return results;
    }
  }

  /**
   * Test session refresh capability
   */
  static async testSessionRefresh(): Promise<{
    success: boolean;
    error?: string;
    beforeSession: any;
    afterSession: any;
  }> {
    try {
      console.log('🔄 Testing session refresh...');

      // Get session before refresh
      const { data: beforeData } = await supabase.auth.getSession();
      
      // Attempt refresh
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      
      if (refreshError) {
        return {
          success: false,
          error: refreshError.message,
          beforeSession: beforeData,
          afterSession: null,
        };
      }

      return {
        success: true,
        beforeSession: beforeData,
        afterSession: refreshData,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        beforeSession: null,
        afterSession: null,
      };
    }
  }

  /**
   * Monitor auth state changes
   */
  static startAuthStateMonitoring(): () => void {
    console.log('👁️ Starting auth state monitoring...');
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`🔔 Auth state change: ${event}`, {
        event,
        hasSession: !!session,
        userId: session?.user?.id,
        expiresAt: session?.expires_at,
        timestamp: new Date().toISOString(),
      });
    });

    return () => {
      console.log('🛑 Stopping auth state monitoring...');
      subscription.unsubscribe();
    };
  }

  /**
   * Test visibility API
   */
  static testVisibilityAPI(): void {
    console.log('👁️ Testing Visibility API...');
    console.log('Document hidden:', document.hidden);
    console.log('Visibility state:', document.visibilityState);
    
    const handleVisibilityChange = () => {
      console.log(`🔄 Visibility changed: ${document.visibilityState} (hidden: ${document.hidden})`);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Test focus events too
    const handleFocus = () => console.log('🎯 Window focused');
    const handleBlur = () => console.log('😴 Window blurred');
    
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    // Return cleanup function
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }
}

// Global diagnostic functions for console use
(window as any).supabaseDiagnostics = SupabaseDiagnostics;