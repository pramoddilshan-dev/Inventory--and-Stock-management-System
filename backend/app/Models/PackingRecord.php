<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PackingRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_name',
        'batch_reference',
        'pack_size',
        'quantity_packed',
        'packing_date'
    ];

    /**
     * Cast attributes to specific types.
     */
    protected $casts = [
        'quantity_packed' => 'integer',
        'packing_date' => 'date',
    ];
}