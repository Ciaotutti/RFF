interface FSAEstablishment {
  FHRSID: number;
  BusinessName: string;
  BusinessType: string;
  BusinessTypeID: number;
  AddressLine1: string;
  AddressLine2?: string;
  AddressLine3?: string;
  AddressLine4?: string;
  PostCode: string;
  RatingValue: string;
  RatingKey: string;
  RatingDate: string;
  LocalAuthorityCode: string;
  LocalAuthorityName: string;
  LocalAuthorityWebSite?: string;
  LocalAuthorityEmailAddress?: string;
  scores?: {
    Hygiene?: number;
    Structural?: number;
    ConfidenceInManagement?: number;
  };
  geocode?: {
    longitude: string;
    latitude: string;
  };
}

interface FSASearchResponse {
  establishments: FSAEstablishment[];
  meta: {
    dataSource: string;
    extractDate: string;
    itemCount: number;
    returncode: string;
    totalCount: number;
    totalPages: number;
    pageSize: number;
    pageNumber: number;
  };
}

export interface FSAVerificationResult {
  status: 'verified' | 'not_found' | 'failed';
  establishment?: {
    id: string;
    businessName: string;
    ratingValue: string;
    ratingDate: string;
    localAuthority: string;
    address: string;
    postCode: string;
  };
  matchConfidence?: 'high' | 'medium' | 'low';
  error?: string;
}

function normalizeBusinessName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function calculateNameSimilarity(name1: string, name2: string): number {
  const normalized1 = normalizeBusinessName(name1);
  const normalized2 = normalizeBusinessName(name2);
  
  if (normalized1 === normalized2) return 1;
  
  const words1 = normalized1.split(' ');
  const words2 = normalized2.split(' ');
  
  const commonWords = words1.filter(word => words2.includes(word));
  const totalWords = new Set([...words1, ...words2]).size;
  
  return commonWords.length / totalWords;
}

export async function searchFSAEstablishments(
  businessName: string,
  postcode?: string
): Promise<FSAEstablishment[]> {
  const baseUrl = 'https://api.ratings.food.gov.uk/Establishments';
  
  const params = new URLSearchParams({
    name: businessName,
    pageSize: '20',
  });
  
  if (postcode) {
    params.append('address', postcode);
  }
  
  try {
    const response = await fetch(`${baseUrl}?${params}`, {
      headers: {
        'x-api-version': '2',
        'Accept': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.error(`FSA API error: ${response.status} ${response.statusText}`);
      return [];
    }
    
    const data: FSASearchResponse = await response.json();
    return data.establishments || [];
  } catch (error) {
    console.error('FSA API request failed:', error);
    return [];
  }
}

export async function verifyFSACompliance(
  businessName: string,
  postcode?: string
): Promise<FSAVerificationResult> {
  try {
    const establishments = await searchFSAEstablishments(businessName, postcode);
    
    if (establishments.length === 0) {
      const partialNameSearch = businessName.split(' ').slice(0, 2).join(' ');
      const broadSearch = await searchFSAEstablishments(partialNameSearch, postcode);
      
      if (broadSearch.length === 0) {
        return {
          status: 'not_found',
          error: `No food hygiene rating found for "${businessName}". The business may not be registered with the FSA or may be registered under a different name.`,
        };
      }
      
      establishments.push(...broadSearch);
    }
    
    let bestMatch: FSAEstablishment | null = null;
    let bestScore = 0;
    
    for (const est of establishments) {
      const score = calculateNameSimilarity(businessName, est.BusinessName);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = est;
      }
    }
    
    if (!bestMatch || bestScore < 0.3) {
      return {
        status: 'not_found',
        error: `No matching business found. Closest match was "${establishments[0]?.BusinessName || 'none'}"`,
      };
    }
    
    const matchConfidence: 'high' | 'medium' | 'low' = 
      bestScore >= 0.8 ? 'high' : 
      bestScore >= 0.5 ? 'medium' : 'low';
    
    const address = [
      bestMatch.AddressLine1,
      bestMatch.AddressLine2,
      bestMatch.AddressLine3,
      bestMatch.AddressLine4,
    ].filter(Boolean).join(', ');
    
    return {
      status: 'verified',
      establishment: {
        id: String(bestMatch.FHRSID),
        businessName: bestMatch.BusinessName,
        ratingValue: bestMatch.RatingValue,
        ratingDate: bestMatch.RatingDate,
        localAuthority: bestMatch.LocalAuthorityName,
        address,
        postCode: bestMatch.PostCode,
      },
      matchConfidence,
    };
  } catch (error) {
    console.error('FSA verification failed:', error);
    return {
      status: 'failed',
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

export function getRatingDescription(rating: string): {
  label: string;
  description: string;
  color: 'green' | 'yellow' | 'orange' | 'red' | 'gray';
} {
  switch (rating) {
    case '5':
      return { label: 'Very Good', description: 'Hygiene standards are very good', color: 'green' };
    case '4':
      return { label: 'Good', description: 'Hygiene standards are good', color: 'green' };
    case '3':
      return { label: 'Generally Satisfactory', description: 'Hygiene standards are generally satisfactory', color: 'yellow' };
    case '2':
      return { label: 'Improvement Necessary', description: 'Some improvement is necessary', color: 'orange' };
    case '1':
      return { label: 'Major Improvement Necessary', description: 'Major improvement is necessary', color: 'red' };
    case '0':
      return { label: 'Urgent Improvement Required', description: 'Urgent improvement is required', color: 'red' };
    case 'Exempt':
      return { label: 'Exempt', description: 'This business is exempt from the rating scheme', color: 'gray' };
    case 'AwaitingInspection':
      return { label: 'Awaiting Inspection', description: 'This business is awaiting its first inspection', color: 'gray' };
    default:
      return { label: 'Unknown', description: 'Rating information not available', color: 'gray' };
  }
}
