<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinalItem extends Model
{
    protected $fillable = [
    'item_name', 
    'item_code', 
    'uom',
    'cost_price', 
    'selling_price', 
    'shelf_life_days'
];

}
