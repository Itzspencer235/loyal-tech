import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export type Rating = { product_id: number; avg_rating: number; review_count: number }

export function useRatings() {
  const [ratings, setRatings] = useState<Record<number, Rating>>({})
  useEffect(() => {
    supabase.from('product_ratings').select('*').then(({ data }) => {
      if (data) setRatings(Object.fromEntries((data as Rating[]).map((r) => [r.product_id, r])))
    })
  }, [])
  return ratings
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Loyal Tech` : 'Loyal Tech — Rwanda Computer Solutions'
  }, [title])
}
